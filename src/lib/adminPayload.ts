import { cleanExternalUrl, slugify } from "./format";

export const collectionFiles = {
  games: "games.json",
  builds: "builds.json",
  guias: "guias.json",
  links: "links.json",
  site: "site.json",
} as const;

export type CollectionKey = keyof typeof collectionFiles;

export function isCollectionKey(value: unknown): value is CollectionKey {
  return typeof value === "string" && value in collectionFiles;
}

/** Valida e normaliza o que o editor manda salvar (slugs únicos, links limpos). */
export function normalizeCollection(
  collection: CollectionKey,
  data: unknown,
): { ok: true; payload: unknown } | { ok: false; error: string } {
  if (data === undefined || data === null) return { ok: false, error: "Nada pra salvar." };

  if (collection === "site") {
    if (typeof data !== "object" || Array.isArray(data)) return { ok: false, error: "Dados do site inválidos." };
    return { ok: true, payload: data };
  }
  if (!Array.isArray(data)) return { ok: false, error: "A coleção precisa ser uma lista." };
  if (collection === "links") return { ok: true, payload: data };

  const usedSlugs = new Set<string>();
  const payload = (data as Record<string, unknown>[]).map((item, index) => {
    const existing = typeof item.slug === "string" ? item.slug.trim() : "";
    const source = String(item.name ?? item.title ?? "");
    const base = existing || slugify(source) || `${collection}-${index + 1}`;
    let unique = base;
    let suffix = 2;
    while (usedSlugs.has(unique)) {
      unique = `${base}-${suffix++}`;
    }
    usedSlugs.add(unique);
    const next: Record<string, unknown> = unique === existing ? { ...item } : { ...item, slug: unique };
    for (const urlKey of ["atlasUrl", "tradeUrl", "pobUrl"] as const) {
      if (typeof next[urlKey] === "string" && next[urlKey].trim()) {
        next[urlKey] = cleanExternalUrl(next[urlKey]);
      }
    }
    return next;
  });
  return { ok: true, payload };
}
