import { collectionFiles, isCollectionKey, normalizeCollection } from "../../../src/lib/adminPayload";
import { writeRepoText } from "../../../src/lib/github";
import { json, type Ctx } from "../../../src/lib/pagesEnv";

export const onRequestPost = async ({ request, env }: Ctx) => {
  let body: { collection?: unknown; data?: unknown };
  try {
    body = await request.json();
  } catch {
    return json({ error: "JSON inválido." }, 400);
  }

  if (!isCollectionKey(body.collection)) return json({ error: "Coleção desconhecida." }, 400);
  const result = normalizeCollection(body.collection, body.data);
  if (!result.ok) return json({ error: result.error }, 400);

  try {
    await writeRepoText(
      env,
      `content/${collectionFiles[body.collection]}`,
      `${JSON.stringify(result.payload, null, 2)}\n`,
      `content: atualiza ${body.collection} pelo painel`,
    );
    return json({ ok: true, storage: "github" });
  } catch (error) {
    return json({ error: error instanceof Error ? error.message : "Falha ao salvar." }, 500);
  }
};
