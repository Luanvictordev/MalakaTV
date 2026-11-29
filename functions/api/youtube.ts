import { fetchLatestYoutubeVideos } from "../../src/lib/youtubeFeed";
import { json } from "../../src/lib/pagesEnv";

export const onRequestGet = async () => {
  const videos = await fetchLatestYoutubeVideos();
  return json(
    { ok: videos.length > 0, videos },
    200,
    { "cache-control": "public, max-age=600, s-maxage=600" },
  );
};
