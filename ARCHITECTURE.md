# Architecture

## Что это

Прототип платформы отчётов: пользователь выбирает тип отчёта и формат, запускает генерацию — сервер ставит задачу в очередь, воркер генерирует файл в фоне, кладёт его в объектное хранилище и обновляет статус. Пользователь опрашивает статус и скачивает результат. Ключевая идея: добавление нового отчёта не требует трогать инфраструктуру — только написать один класс и пару строк конфигурации.

---

## Компоненты и потоки данных

```
┌─────────────────────────────────────────────────────────────────────┐
│                          docker-compose                             │
│                                                                     │
│  ┌──────────┐   ┌─────────┐   ┌───────────────┐   ┌─────────────┐ │
│  │ postgres │   │  redis  │   │    server     │   │    minio    │ │
│  │  :5432   │   │  :6379  │   │    :8000      │   │  :9000 API  │ │
│  └────┬─────┘   └────┬────┘   └──────┬────────┘   │  :9001 UI   │ │
│       │              │               │             └──────┬──────┘ │
│       └──────────────┴───────────────┘                    │        │
│                                                            │        │
│  minio-init: создаёт bucket 'reports',                    │        │
│  ставит анонимный download-policy                         │        │
└─────────────────────────────────────────────────────────────────────┘

Поток запроса на генерацию:

Browser
  │
  ├─ POST /api/report-runs { reportId, format, parameters }
  │     │
  │     ├─ Validate: reportId существует в таблице reports
  │     ├─ Validate: format входит в supportedFormats отчёта
  │     ├─ INSERT report_runs (status=pending)
  │     ├─ queue.add('generate', { runId })
  │     └─ ← 201 { id: runId }
  │
  ├─ GET /api/report-runs/:id  (polling каждые 2s, пока pending/running)
  │     └─ ← { status, ... }
  │
  └─ GET /api/report-runs/:id/download  (когда status=completed)
        ├─ StorageService.getPresignedDownloadUrl(filePath) → presigned URL
        │  (если S3_PUBLIC_ENDPOINT задан — origin в URL заменяется на публичный)
        └─ ← 302 redirect → MinIO presigned URL → файл

BullMQ Worker (в том же process, отдельный поток event loop):
  ├─ job.data = { runId }
  ├─ UPDATE status=running, startedAt=now()
  ├─ findOne(runId) → { reportId, format, parameters }
  ├─ GeneratorsRegistry.get(reportId).generate(params, format) → Buffer
  ├─ StorageService.upload(buffer, `${runId}.${format}`) → s3Key
  ├─ UPDATE status=completed, filePath=s3Key, completedAt=now()
  └─ При ошибке: UPDATE status=failed, errorMessage → re-throw
     (BullMQ retry подхватит при настроенной backoff-политике)
```

### Границы ответственности

| Компонент                 | Зона ответственности                                                                                   |
| ------------------------- | ------------------------------------------------------------------------------------------------------ |
| `ReportRunsController`    | HTTP: принять запрос, вернуть ответ / redirect                                                         |
| `ReportRunsService`       | Бизнес-логика: валидация reportId + format, CRUD runs                                                  |
| `ReportRunsProcessor`     | Воркер: оркестрация (статусы, вызов генератора, S3)                                                    |
| `IReportGenerator` / impl | Чистая генерация: параметры → Buffer. Без знания о очереди, S3 или статусах                            |
| `StorageService`          | Единственное место, знающее про S3 API, ключи и presigned URLs                                         |
| `DatabaseModule`          | Соединение с PostgreSQL, авто-миграции при старте, Drizzle-инстанс                                     |
| `seed.ts`                 | Скрипт заполнения БД; в Docker запускается как `server-seed` сервис автоматически после старта сервера |

---

## Структура модулей (backend)

```
apps/server/src/
│
├── main.ts                  # bootstrap: CORS, ValidationPipe, prefix /api, PORT=8000
├── app.module.ts            # корень: CoreModule + ReportsModule + ReportRunsModule
├── seed.ts                  # standalone скрипт: в Docker — server-seed сервис; локально — pnpm seed
│
├── core/                    # инфраструктура (все три модуля — global)
│   ├── database/            # pg Pool + Drizzle (миграции применяет server-migrate сервис через drizzle-kit)
│   ├── queue/               # BullMQ.forRoot с Redis-соединением
│   └── storage/             # StorageService: upload() / getPresignedDownloadUrl() / delete()
│
├── reports/                 # GET /api/reports → читает из таблицы reports
│
├── report-runs/
│   ├── report-runs.controller.ts  # POST, GET /, GET /:id, GET /:id/download
│   ├── report-runs.service.ts     # create() / findAll() / findOne() / updateStatus()
│   ├── report-runs.processor.ts   # @Processor('report-generation') — BullMQ WorkerHost
│   └── dto/create-run.dto.ts      # { reportId, format, parameters? }
│
└── generators/
    ├── generator.interface.ts      # IReportGenerator + REPORT_GENERATORS token
    ├── base-report.generator.ts   # abstract: fetchData / renderXlsx / renderPdf
    ├── generators.registry.ts     # Map<reportId, IReportGenerator>
    ├── generators.module.ts       # GENERATOR_CLASSES array → providers + registry
    ├── sales-summary/             # данные из PostgreSQL (таблица sales)
    └── github-trending/           # данные из GitHub public API
```

### Ключевой контракт — IReportGenerator

```typescript
interface IReportGenerator {
  readonly reportId: string; // уникальный ID; должен совпадать с id в REPORTS_DATA в seed.ts
  readonly name: string;
  readonly description: string;
  readonly supportedFormats: ReportFormat[];
  readonly parametersSchema: Record<string, unknown>; // JSON Schema — описывает параметры для UI-формы
  generate(
    params: Record<string, unknown>,
    format: ReportFormat,
  ): Promise<Buffer>;
}
```

Генератор ничего не знает про очередь, S3 или статусы. Он принимает параметры и возвращает буфер — больше ничего.

`BaseReportGenerator` реализует `generate()` через Template Method: вызывает `fetchData()`, потом диспатчит в `renderXlsx()` или `renderPdf()`. Наследник переопределяет только эти три метода.

---

## Структура фронтенда (FSD)

```
apps/web/src/
│
├── routes/                              # TanStack Router, file-based routing
│   ├── __root.tsx                       # ThemeProvider, Toaster
│   └── (app)/
│       ├── _appLayout.tsx               # Header + max-width wrapper
│       ├── _appLayout/index.tsx         # Список запусков (report runs)
│       └── _appLayout/templates.tsx     # Список доступных типов отчётов
│
├── entities/
│   ├── report/    # ReportRun: список с статусами + useReportList (React Query)
│   └── template/  # Report: список шаблонов + useTemplateList
│
├── features/
│   ├── generate-report/   # Dropdown по форматам → POST /api/report-runs
│   └── download-report/   # Кнопка скачать → GET /api/report-runs/:id/download → blob
│
└── shared/
    ├── api/client.ts  # fetch-обёртка с VITE_SERVER_URL
    └── ui/            # Header, Logo, ThemeToggle, StatusBadge, Loader
```

`useReportList` в React Query настроен так: пока в списке есть runs со статусом `pending` или `running`, `refetchInterval = 2000`. Когда все завершены — polling останавливается автоматически.

---

## Как добавить новый отчёт

**Шаг 1 — Создать генератор**

```typescript
// apps/server/src/generators/my-report/my-report.generator.ts
import { Injectable } from '@nestjs/common';
import { BaseReportGenerator } from '../base-report.generator';

@Injectable()
export class MyReportGenerator extends BaseReportGenerator<MyData[]> {
  readonly reportId = 'my-report';
  readonly name = 'My Report';
  readonly description = 'Что делает этот отчёт';
  readonly supportedFormats = ['xlsx', 'pdf'] as const;
  readonly parametersSchema = {
    type: 'object',
    properties: {
      from: { type: 'string', format: 'date', title: 'Date From' },
    },
    required: ['from'],
  };

  protected async fetchData(params: Record<string, unknown>): Promise<MyData[]> {
    // получить данные откуда угодно: DB, внешний API, файл
    return [];
  }

  protected async renderXlsx(data: MyData[]): Promise<Buffer> { ... }
  protected async renderPdf(data: MyData[]): Promise<Buffer> { ... }
}
```

**Шаг 2 — Зарегистрировать в модуле**

```typescript
// apps/server/src/generators/generators.module.ts
const GENERATOR_CLASSES = [
  SalesSummaryGenerator,
  GitHubTrendingGenerator,
  MyReportGenerator, // ← добавить сюда
];
```

**Шаг 3 — Добавить запись в seed и запустить**

`GET /api/reports` читает из таблицы `reports` в БД. Без записи там — отчёт не появится в UI, даже если генератор зарегистрирован в NestJS. Запись добавляется через CLI-скрипт `seed.ts` (в рамках тестового задания):

```typescript
// apps/server/src/seed.ts — добавить в REPORTS_DATA:
{
  id: 'my-report',         // должен совпадать с reportId в генераторе
  name: 'My Report',
  description: 'Что делает этот отчёт',
  supportedFormats: ['xlsx', 'pdf'],
  parametersSchema: { /* тот же JSON Schema */ },
},
```

```bash
pnpm seed   # INSERT ... ON CONFLICT DO NOTHING — безопасно запускать повторно
```

**Шаг 4 — (если нужна новая таблица) Schema + миграция**

```bash
# добавить schema в packages/db/src/schema/, экспортировать из index.ts
pnpm db:generate   # Drizzle генерирует SQL-файл миграции
# миграции применятся автоматически при следующем старте сервера
```

---

## Альтернативы

### 1. BullMQ + Redis для очереди задач

**Рассматривал:**

- Простой `async/await` внутри request handler — не подходит: при рестарте сервера незавершённые задачи теряются, HTTP-соединение таймаутит
- pg-boss (очередь поверх PostgreSQL) — убирает отдельный Redis, но слабее с retry-семантикой и concurrency; интеграция с NestJS ручная
- BullMQ — де-факто стандарт для NestJS async jobs: нативный `@nestjs/bullmq`, `@Processor`/`WorkerHost`, retry с exponential backoff из коробки, вся очередь persistent в Redis

**Почему BullMQ:** Генерация — долгая операция (секунды, иногда минуты при внешних API). Нужны: гарантия исполнения при рестарте, retry при сбоях, изоляция от HTTP event loop. BullMQ даёт всё это с минимальным boilerplate.

### 2. MinIO как S3-совместимое хранилище в режиме разработки

**Рассматривал:**

- Локальная файловая система + serve через Express — проще в разработке, но не воспроизводит prod, presigned URLs не работают, горизонтальное масштабирование невозможно

**Почему MinIO:** `StorageService` использует `@aws-sdk/client-s3` с `endpoint` и `forcePathStyle: true`. В проде достаточно убрать `endpoint` и поменять credentials — код не меняется. `S3_PUBLIC_ENDPOINT` позволяет подменять origin в presigned URL: внутри Docker воркер пишет через `http://minio:9000`, браузер скачивает через `http://localhost:9000`.

### 3. Template Method в BaseReportGenerator

**Рассматривал:**

- Каждый генератор реализует `generate()` — неизбежное дублирование dispatch-логики `if (format === 'pdf') ... else ...` в каждом классе
- Отдельный `FormatService`, который принимает данные и рендерит — лишний слой без реальной пользы на данном масштабе

**Почему Template Method:** Базовый класс инкапсулирует одно правило: `fetchData → renderXlsx | renderPdf`. Разработчик нового отчёта не может ошибиться в dispatch. `fetchData` типизирован через generic — данные прокидываются правильно без приведений типов.

### 4. Drizzle ORM вместо TypeORM / Prisma

**Рассматривал:**

- TypeORM — нативный для NestJS, но decorator-heavy API, ActiveRecord антипаттерн, слабая типизация в сложных where-условиях
- Prisma — отличная типизация, но codegen в отдельный шаг сборки, тяжелее в monorepo, binary engine (~50MB)

**Почему Drizzle:** Schema = TypeScript, query builder типизирован на уровне where-условий, миграции генерируются CLI и коммитятся как SQL (читаемо в git). Нет codegen в процессе dev/build. Миграции применяются отдельным `server-migrate` сервисом через `drizzle-kit migrate` до старта сервера.

### 5. ExcelJS + PDFKit вместо Puppeteer

**Рассматривал:**

- Puppeteer/Playwright (HTML → PDF) — универсально, поддерживает инфографику, но +Chromium (~130MB) в Docker-образ, медленный холодный старт, нестабилен в Alpine
- pdf-lib — низкоуровневый, хорошо для манипуляции с готовыми PDF, неудобен для генерации с нуля

**Почему ExcelJS + PDFKit:** Чистый Node.js, без системных зависимостей, работает в Alpine. Для прото нет сложной инфографики — таблицы и списки. Если понадобятся графики, проще добавить `chartjs-node-canvas` (рендерит chart в Buffer, который PDFKit встраивает как изображение), чем тащить Chromium.

---

### Упрощения, сделанные в рамках тестового задания

**Параметры отчёта в UI захардкожены**
В `use-generate-report.ts` параметры фиксированы (`dateFrom: '2024-01-01'`, `dateTo: '2024-12-31'`). Форма, которая рендерится из `parametersSchema`, не реализована. `parametersSchema` передаётся через `GET /api/reports` и содержит всё необходимое (тип, title, required, default) для автоматической генерации формы через react-hook-form + zod — но в рамках тестового это не реализовано. Запуск GitHub Trending тоже идёт с дефолтными параметрами.

**Нет аутентификации**
API полностью открыт. В реальном продукте нужны JWT + refresh tokens, изоляция runs по `userId`, проверка прав на скачивание.

**Polling вместо push-уведомлений**
Фронтенд опрашивает `/api/report-runs` каждые 2 секунды пока есть незавершённые задачи. Рабочая схема, но при большом числе пользователей создаёт лишнюю нагрузку. Правильнее — SSE (`EventSource`) или WebSocket: воркер публикует событие после `updateStatus`, сервер пушит его клиенту.

**Нет валидации параметров по JSON Schema на сервере**
Формат (`xlsx`/`pdf`) проверяется. Содержимое `parameters` — нет. Передаётся в генератор как есть; генераторы выставляют дефолты самостоятельно. В проде нужна валидация до постановки задачи в очередь.

**Нет пагинации**
`GET /api/report-runs` возвращает все записи. При тысячах runs это станет проблемой.

**Файлы в S3 не удаляются**
После скачивания S3-ключ остаётся навсегда. Нужна lifecycle-политика на уровне MinIO/S3 (TTL) или фоновая задача на удаление старых файлов. Можно сделать таску по крону.

**Воркер в одном процессе с HTTP-сервером**
`ReportRunsProcessor` работает в том же Node.js-процессе. При тяжёлой генерации конкурирует с обработкой HTTP-запросов за event loop. В проде — вынести в отдельный сервис без HTTP-части.

**Нет observability**
Логи пишутся через NestJS `Logger` в stdout. Нет structured logging (JSON), нет correlation ID для трассировки от HTTP через очередь до воркера, нет метрик, нет алертов.

**Нет тестов**
Скелет e2e есть (`test/app.e2e-spec.ts`), тестов нет. Генераторы — наиболее тестируемая часть: `fetchData` можно замокать, `renderXlsx`/`renderPdf` — проверять по размеру и структуре буфера.

### Что добавить для продакшена

- **Auth** — JWT + refresh tokens, `userId` на runs, проверка при `GET /:id/download` что run принадлежит текущему пользователю
- **Динамические формы** — рендер из `parametersSchema` (JSON Schema → react-hook-form + zod)
- **SSE / WebSocket** — push-уведомления о смене статуса вместо polling
- **Валидация parameters** — до постановки job в очередь
- **Пагинация** — на `GET /api/report-runs`
- **S3 lifecycle** — TTL на сгенерированные файлы
- **Отдельный воркер-сервис** — изоляция от HTTP, независимое масштабирование реплик
- **Structured logging** — JSON + correlation ID (HTTP request → queue job → worker)
- **Метрики** — prometheus: время генерации по reportId, queue depth, error rate
- **Health checks** — `/health` с проверкой DB, Redis, S3 connectivity
- **Rate limiting** — на создание runs (NestJS Throttler)
- **E2E тесты** — генерация обоих отчётов в обоих форматах, проверка redirect на скачивание
- **CI/CD** — lint → test → build → push Docker image → deploy
