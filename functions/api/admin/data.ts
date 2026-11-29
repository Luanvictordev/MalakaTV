import { collectionFiles } from "../../../src/lib/adminPayload";
import { readRepoFile } from "../../../src/lib/github";
import { json, type Ctx } from "../../../src/lib/pagesEnv";

// Conteúdo mais recente direto do GitHub (o site publicado pode estar ~2 min atrasado),
// pra o editor nunca sobrescrever uma edição recente com dados velhos.
export const onRequestGet = async ({ env }: Ctx) => {
  try {
    const entries = await Promise.all(
      Object.entries(collectionFiles).map(async ([key, file]) => {
        const found = await readRepoFile(env, `content/${file}`);
        if (!found) throw new Error(`content/${file} não existe no repositório.`);
        return `${JSON.stringify(key)}:${found.text}`;
      }),
    );
    return new Response(`{${entries.join(",")}}`, {
      headers: { "content-type": "application/json", "cache-control": "no-store" },
    });
  } catch (error) {
    return json({ error: error instanceof Error ? error.message : "Falha ao carregar." }, 500);
  }
};
