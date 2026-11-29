import { createElement } from "react";
import { ImageResponse } from "next/og";
import atlasJson from "../../../../public/atlas/atlas-tree-3.30.json";
import { resolveAtlasTreeUrl } from "@/lib/atlasTree";
import {
  atlasThumbName,
  buildAtlasGeometry,
  needsAtlasThumb,
  renderAtlasSvg,
  type AtlasGeometry,
  type RawAtlasJson,
} from "@/lib/atlasThumb";
import { getGuides } from "@/lib/content";

// Gerado no build (site estático): uma miniatura por farm sem vídeo/imagem, mais a "default".
export const dynamic = "force-static";
export const dynamicParams = false;

let geometry: AtlasGeometry | null = null;

export async function generateStaticParams() {
  const guides = (await getGuides()).filter(needsAtlasThumb);
  const names = new Set(["default", ...guides.map(atlasThumbName)]);
  return [...names].flatMap((name) => [{ file: `${name}.svg` }, { file: `${name}.png` }]);
}

export async function GET(_request: Request, { params }: { params: Promise<{ file: string }> }) {
  const { file } = await params;
  const match = file.match(/^(.+)\.(svg|png)$/);
  if (!match) return new Response("Not found", { status: 404 });
  const [, name, format] = match;

  geometry ??= buildAtlasGeometry(atlasJson as unknown as RawAtlasJson);

  const guide = name === "default" ? undefined : (await getGuides()).find((item) => item.slug === name);
  const decoded = guide?.atlasUrl ? await resolveAtlasTreeUrl(guide.atlasUrl) : null;
  const svg = renderAtlasSvg(geometry, decoded?.hashes ?? []);

  if (format === "png") {
    const dataUrl = `data:image/svg+xml;base64,${Buffer.from(svg, "utf8").toString("base64")}`;
    return new ImageResponse(
      createElement("img", {
        src: dataUrl,
        alt: "",
        width: 1280,
        height: 720,
        style: { width: "1280px", height: "720px" },
      }),
      { width: 1280, height: 720 },
    );
  }

  return new Response(svg, { headers: { "Content-Type": "image/svg+xml; charset=utf-8" } });
}
