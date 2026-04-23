FROM node:22-alpine AS pruner
RUN npm install -g turbo@latest
WORKDIR /app
COPY . .
RUN turbo prune server --docker

FROM node:22-alpine AS builder
RUN npm install -g pnpm
WORKDIR /app

COPY --from=pruner /app/out/json/ .
COPY --from=pruner /app/out/pnpm-lock.yaml ./pnpm-lock.yaml
COPY .npmrc .

RUN pnpm install --frozen-lockfile

COPY --from=pruner /app/out/full/ .

RUN pnpm --filter server build

FROM node:22-alpine AS runner
WORKDIR /app

ENV NODE_ENV=production

COPY --from=builder /app/node_modules ./node_modules
COPY --from=builder /app/apps/server/node_modules ./apps/server/node_modules

COPY --from=builder /app/apps/server/dist ./apps/server/dist

COPY --from=pruner /app/packages/db/src/migrations ./apps/server/migrations

COPY --from=pruner /app/apps/server/package.json ./apps/server/package.json

EXPOSE 8000

CMD ["node", "apps/server/dist/main"]
