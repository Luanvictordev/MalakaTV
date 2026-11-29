import { SESSION_COOKIE, readCookie, verifySession } from "../../../src/lib/authCore";
import { json, type Ctx } from "../../../src/lib/pagesEnv";

export const onRequest = async ({ request, env, next }: Ctx) => {
  if (!env.ADMIN_SESSION_SECRET || !env.ADMIN_PASSWORD) {
    return json({ error: "Configure ADMIN_PASSWORD e ADMIN_SESSION_SECRET no Cloudflare Pages." }, 503);
  }
  const cookie = readCookie(request.headers.get("cookie"), SESSION_COOKIE);
  if (!(await verifySession(env.ADMIN_SESSION_SECRET, cookie))) {
    return json({ error: "Faça login pra continuar." }, 401);
  }
  return next();
};
