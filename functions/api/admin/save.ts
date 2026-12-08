import { collectionFiles, isCollectionKey, normalizeCollection, type CollectionKey } from "../../../src/lib/adminPayload";
import { writeRepoBatch } from "../../../src/lib/github";
import { json, type Ctx } from "../../../src/lib/pagesEnv";

type SaveEntry = { collection?: unknown; data?: unknown };

export const onRequestPost = async ({ request, env }: Ctx) => {
  let body: { collection?: unknown; data?: unknown; batch?: SaveEntry[] };
  try {
    body = await request.json();
  } catch {
    return json({ error: "JSON inválido." }, 400);
  }

  const entries: SaveEntry[] = Array.isArray(body.batch)
    ? body.batch
    : [{ collection: body.collection, data: body.data }];

  if (entries.length === 0) return json({ error: "Nenhuma alteração para salvar." }, 400);

  const files: { path: string; text: string }[] = [];
  const names: CollectionKey[] = [];

  for (const entry of entries) {
    if (!isCollectionKey(entry.collection)) {
      return json({ error: "Coleção desconhecida." }, 400);
    }
    const result = normalizeCollection(entry.collection, entry.data);
    if (!result.ok) return json({ error: result.error }, 400);
    files.push({
      path: `content/${collectionFiles[entry.collection]}`,
      text: `${JSON.stringify(result.payload, null, 2)}\n`,
    });
    names.push(entry.collection);
  }

  try {
    const label = names.join(", ");
    const commit = await writeRepoBatch(env, files, `content: atualiza ${label} pelo painel`);
    return json({ ok: true, storage: "github", saved: names, commit });
  } catch (error) {
    return json({ error: error instanceof Error ? error.message : "Falha ao salvar." }, 500);
  }
};
