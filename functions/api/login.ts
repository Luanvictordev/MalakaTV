import { createSessionValue, passwordMatches, sessionCookie } from "../../src/lib/authCore";
import { json, type Ctx } from "../../src/lib/pagesEnv";

export const onRequestPost = async ({ request, env }: Ctx) => {
  const secret = env.ADMIN_SESSION_SECRET;
  const expected = env.ADMIN_PASSWORD;
  if (!secret || !expected) return json({ error: "Login não configurado neste ambiente." }, 503);

  let password = "";
  try {
    password = String(((await request.json()) as { password?: unknown }).password ?? "");
  } catch {
    return json({ error: "Requisição inválida." }, 400);
  }
  if (!password) return json({ error: "Digite a senha." }, 400);
  if (!(await passwordMatches(secret, expected, password))) return json({ error: "Senha inválida." }, 401);

  return json({ ok: true }, 200, { "set-cookie": sessionCookie(await createSessionValue(secret)) });
};
