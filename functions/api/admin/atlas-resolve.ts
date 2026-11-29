import { resolveAtlasTreeUrl } from "../../../src/lib/atlasTree";
import { json, type Ctx } from "../../../src/lib/pagesEnv";

// Só links curtos do PoE Planner precisam de servidor (consulta a API deles).
export const onRequestGet = async ({ request }: Ctx) => {
  const url = new URL(request.url).searchParams.get("url")?.trim() ?? "";
  if (!url) return json({ ok: false, hashes: [], count: 0 }, 400);

  const decoded = await resolveAtlasTreeUrl(url);
  if (!decoded) return json({ ok: false, hashes: [], count: 0 });
  return json({ ok: true, hashes: decoded.hashes, count: decoded.hashes.length });
};
