import { slugify } from "../../../src/lib/format";
import { writeRepoBase64 } from "../../../src/lib/github";
import { json, type Ctx } from "../../../src/lib/pagesEnv";

const types: Record<string, string> = {
  "image/png": "png",
  "image/jpeg": "jpg",
  "image/webp": "webp",
  "image/gif": "gif",
  "image/avif": "avif",
};
const MAX_BYTES = 5 * 1024 * 1024;

// O navegador manda a imagem já em base64: assim a função só repassa a string pro GitHub
// e não gasta CPU codificando (o plano grátis do Cloudflare dá 10 ms por requisição).
export const onRequestPost = async ({ request, env }: Ctx) => {
  let body: { fileName?: unknown; contentType?: unknown; base64?: unknown };
  try {
    body = await request.json();
  } catch {
    return json({ error: "JSON inválido." }, 400);
  }

  const contentType = typeof body.contentType === "string" ? body.contentType : "";
  const base64 = typeof body.base64 === "string" ? body.base64 : "";
  const ext = types[contentType];
  if (!ext) return json({ error: "Use PNG, JPG, WEBP, GIF ou AVIF." }, 400);
  if (!base64 || !/^[A-Za-z0-9+/]+=*$/.test(base64)) return json({ error: "Nenhum arquivo enviado." }, 400);
  if ((base64.length * 3) / 4 > MAX_BYTES) return json({ error: "Imagem maior que 5MB." }, 400);

  const original = typeof body.fileName === "string" ? body.fileName.replace(/\.[^.]*$/, "") : "";
  const name = `${slugify(original) || "imagem"}-${Date.now().toString(36)}.${ext}`;

  try {
    // [skip ci] evita gastar um build/deploy do Cloudflare Pages a cada upload de print;
    // o deploy único acontece quando o Malaka clicar em "Publicar alterações".
    await writeRepoBase64(
      env,
      `public/media/${name}`,
      base64,
      `content: envia imagem ${name} pelo painel [skip ci]`,
    );
    return json({ url: `/media/${name}` });
  } catch (error) {
    return json({ error: error instanceof Error ? error.message : "Falha ao enviar." }, 500);
  }
};
