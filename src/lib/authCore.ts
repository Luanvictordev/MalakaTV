// Sessão do /admin. Só usa Web Crypto, então roda nas Pages Functions do Cloudflare.
export const SESSION_COOKIE = "malaka_admin";
export const SESSION_DAYS = 30;

const encoder = new TextEncoder();

async function sign(secret: string, payload: string): Promise<string> {
  const key = await crypto.subtle.importKey(
    "raw",
    encoder.encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
  const signature = await crypto.subtle.sign("HMAC", key, encoder.encode(payload));
  return Array.from(new Uint8Array(signature), (b) => b.toString(16).padStart(2, "0")).join("");
}

function safeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

/** Compara a senha digitada com a esperada sem vazar tempo de comparação. */
export async function passwordMatches(secret: string, expected: string, input: string): Promise<boolean> {
  const [a, b] = await Promise.all([sign(secret, `pw:${input}`), sign(secret, `pw:${expected}`)]);
  return safeEqual(a, b);
}

export async function createSessionValue(secret: string): Promise<string> {
  const exp = String(Date.now() + SESSION_DAYS * 24 * 60 * 60 * 1000);
  return `${exp}.${await sign(secret, exp)}`;
}

export async function verifySession(secret: string, value: string | undefined | null): Promise<boolean> {
  if (!value) return false;
  const [exp, signature] = value.split(".");
  if (!exp || !signature || Number(exp) < Date.now()) return false;
  return safeEqual(signature, await sign(secret, exp));
}

export function readCookie(header: string | null, name: string): string | undefined {
  if (!header) return undefined;
  for (const part of header.split(";")) {
    const [key, ...rest] = part.trim().split("=");
    if (key === name) return rest.join("=");
  }
  return undefined;
}

export function sessionCookie(value: string, maxAgeSeconds = SESSION_DAYS * 24 * 60 * 60): string {
  return `${SESSION_COOKIE}=${value}; HttpOnly; Secure; SameSite=Lax; Path=/; Max-Age=${maxAgeSeconds}`;
}
