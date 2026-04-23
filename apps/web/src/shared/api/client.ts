import { env } from "@reports/env/web";

const request = (path: string, init?: RequestInit) =>
  fetch(`${env.VITE_SERVER_URL}${path}`, init).then((res) => {
    if (!res.ok) throw new Error(`${res.status} ${res.statusText}`);
    return res.json();
  });

export const apiClient = {
  get: (path: string) => request(path),
  post: (path: string, body: unknown) =>
    request(path, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    }),
};
