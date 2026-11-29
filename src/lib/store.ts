import { cache } from "react";
import buildsData from "../../content/builds.json";
import gamesData from "../../content/games.json";
import guiasData from "../../content/guias.json";
import linksData from "../../content/links.json";
import siteData from "../../content/site.json";
import type { CollectionKey } from "./adminPayload";

export { collectionFiles, type CollectionKey } from "./adminPayload";

// O site é estático: o conteúdo vem dos JSON de content/ embutidos no build.
// O /admin grava esses JSON via commit no GitHub e o Cloudflare Pages refaz o build.
const collections: Record<CollectionKey, unknown> = {
  games: gamesData,
  builds: buildsData,
  guias: guiasData,
  links: linksData,
  site: siteData,
};

const readCached = cache((key: CollectionKey): unknown => structuredClone(collections[key]));

export async function readCollection<T>(key: CollectionKey): Promise<T> {
  return readCached(key) as T;
}
