// Tipos mínimos das Pages Functions do Cloudflare (evita depender de @cloudflare/workers-types).
export type Env = {
  ADMIN_PASSWORD?: string;
  ADMIN_SESSION_SECRET?: string;
  GITHUB_TOKEN?: string;
  GITHUB_REPO?: string;
  GITHUB_BRANCH?: string;
};

export type Ctx = {
  request: Request;
  env: Env;
  next: () => Promise<Response>;
};

export function json(body: unknown, status = 200, headers?: HeadersInit): Response {
  return Response.json(body, { status, headers: { "cache-control": "no-store", ...headers } });
}
