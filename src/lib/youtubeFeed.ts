export type YoutubeFeedVideo = {
  id: string;
  title: string;
  published: string;
  url: string;
  thumbnail: string;
};

export const MALAKA_YOUTUBE_CHANNEL_ID = "UCA781aASbLbXgJneIJ2h3KA";

function decodeXmlEntities(input: string): string {
  return input
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&apos;/g, "'");
}

export function parseYoutubeRss(xml: string, limit = 5): YoutubeFeedVideo[] {
  const entries = xml.match(/<entry>[\s\S]*?<\/entry>/g) ?? [];
  const videos: YoutubeFeedVideo[] = [];

  for (const entry of entries) {
    const id = entry.match(/<yt:videoId>([^<]+)<\/yt:videoId>/)?.[1]?.trim();
    const rawTitle = entry.match(/<title>([^<]+)<\/title>/)?.[1]?.trim();
    const published = entry.match(/<published>([^<]+)<\/published>/)?.[1]?.trim() ?? "";

    if (!id || !rawTitle) continue;

    videos.push({
      id,
      title: decodeXmlEntities(rawTitle),
      published,
      url: `https://www.youtube.com/watch?v=${id}`,
      thumbnail: `https://i.ytimg.com/vi/${id}/hqdefault.jpg`,
    });

    if (videos.length >= limit) break;
  }

  return videos;
}

export async function fetchLatestYoutubeVideos(
  channelId = MALAKA_YOUTUBE_CHANNEL_ID,
  limit = 5,
): Promise<YoutubeFeedVideo[]> {
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 6000);
    const response = await fetch(
      `https://www.youtube.com/feeds/videos.xml?channel_id=${encodeURIComponent(channelId)}`,
      {
        signal: controller.signal,
        headers: { accept: "application/atom+xml, application/xml, text/xml" },
      },
    );
    clearTimeout(timer);
    if (!response.ok) return [];
    const xml = await response.text();
    return parseYoutubeRss(xml, limit);
  } catch {
    return [];
  }
}
