"use client";

import { useEffect, useState } from "react";
import { Play } from "lucide-react";
import type { YoutubeFeedVideo } from "@/lib/youtubeFeed";

function formatShortDate(iso: string): string {
  if (!iso) return "";
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";
  try {
    return new Intl.DateTimeFormat("pt-BR", {
      day: "2-digit",
      month: "short",
    }).format(date);
  } catch {
    return "";
  }
}

const YT_CACHE_KEY = "malakatv_yt_feed_v1";
const YT_CACHE_TTL_MS = 30 * 60 * 1000;

export default function LatestVideosSection({
  initialVideos,
  youtubeUrl,
  builtAt = 0,
}: {
  initialVideos: YoutubeFeedVideo[];
  youtubeUrl: string;
  builtAt?: number;
}) {
  const [videos, setVideos] = useState<YoutubeFeedVideo[]>(initialVideos);

  useEffect(() => {
    // Se o build estático foi gerado há menos de 30 min, não gasta nenhuma chamada de Function.
    if (builtAt && Date.now() - builtAt < YT_CACHE_TTL_MS && initialVideos.length > 0) {
      return;
    }

    try {
      const cachedRaw = sessionStorage.getItem(YT_CACHE_KEY);
      if (cachedRaw) {
        const cached = JSON.parse(cachedRaw) as { at: number; videos: YoutubeFeedVideo[] };
        if (Array.isArray(cached.videos) && cached.videos.length > 0 && Date.now() - cached.at < YT_CACHE_TTL_MS) {
          setVideos(cached.videos);
          return;
        }
      }
    } catch {
      // sessionStorage indisponível
    }

    let active = true;
    fetch("/api/youtube")
      .then((res) => (res.ok ? (res.json() as Promise<{ ok?: boolean; videos?: YoutubeFeedVideo[] }>) : null))
      .then((data) => {
        if (active && data?.ok && Array.isArray(data.videos) && data.videos.length > 0) {
          setVideos(data.videos);
          try {
            sessionStorage.setItem(YT_CACHE_KEY, JSON.stringify({ at: Date.now(), videos: data.videos }));
          } catch {
            // ignora erro de quota
          }
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [builtAt, initialVideos.length]);

  if (videos.length === 0) return null;

  const [featured, ...rest] = videos;
  const secondary = rest.slice(0, 4);

  return (
    <section className="border-t border-ink/10 bg-canvas-soft py-10 sm:py-16">
      <div className="mx-auto max-w-[1200px] px-5">
        <div className="flex flex-wrap items-end justify-between gap-3 sm:gap-5">
          <div className="max-w-2xl">
            <p className="eyebrow">YouTube</p>
            <h2 className="mt-2 font-display text-[1.75rem] font-extrabold leading-[1.05] tracking-[-0.02em] text-ink sm:text-[2.5rem]">
              Últimos vídeos
            </h2>
            <p className="mt-2 text-[15px] leading-relaxed text-body">
              Novidades de PoE 1 e PoE 2, análises, builds e guias direto do canal.
            </p>
          </div>
          <a href={youtubeUrl} target="_blank" rel="noreferrer" className="link-arrow">
            Visitar canal →
          </a>
        </div>

        <div className="mt-6 grid gap-4 sm:mt-8 lg:grid-cols-3">
          {/* Vídeo mais recente (destaque grande 2/3) */}
          <a
            href={featured.url}
            target="_blank"
            rel="noreferrer"
            className="card group relative flex min-w-0 flex-col overflow-hidden p-2.5 transition-all duration-200 hover:-translate-y-0.5 hover:ring-2 hover:ring-primary hover:shadow-[0_12px_28px_-14px_rgba(14,15,12,0.14)] lg:col-span-2"
          >
            <div className="relative aspect-video overflow-hidden rounded-2xl bg-chrome lg:h-full lg:min-h-[340px]">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={featured.thumbnail}
                alt={featured.title}
                loading="lazy"
                className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
              />
              <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-chrome/90 via-chrome/25 to-transparent" />
              <div className="absolute left-3.5 top-3.5 flex items-center gap-2">
                <span className="badge badge-lime-solid">Novo</span>
                {featured.published ? (
                  <span className="rounded-full bg-chrome/80 px-2.5 py-0.5 text-[11px] font-semibold text-on-chrome backdrop-blur">
                    {formatShortDate(featured.published)}
                  </span>
                ) : null}
              </div>
              <span className="absolute right-3.5 top-3.5 flex h-10 w-10 items-center justify-center rounded-full bg-primary text-on-primary shadow-md transition-transform duration-200 group-hover:scale-110">
                <Play className="ml-0.5 h-4 w-4 fill-current" aria-hidden="true" />
              </span>
              <div className="absolute inset-x-0 bottom-0 p-4 sm:p-6">
                <h3 className="line-clamp-2 font-display text-xl font-extrabold leading-tight tracking-tight text-on-chrome sm:text-2xl">
                  {featured.title}
                </h3>
              </div>
            </div>
          </a>

          {/* Próximos 4 vídeos (grade 2x2 à direita) */}
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-2">
            {secondary.map((video) => (
              <a
                key={video.id}
                href={video.url}
                target="_blank"
                rel="noreferrer"
                className="card group flex min-w-0 flex-col overflow-hidden p-2 transition-all duration-200 hover:-translate-y-0.5 hover:ring-2 hover:ring-primary"
              >
                <div className="relative aspect-video overflow-hidden rounded-xl bg-chrome">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={video.thumbnail}
                    alt={video.title}
                    loading="lazy"
                    className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.04]"
                  />
                  {video.published ? (
                    <span className="absolute bottom-1.5 right-1.5 rounded-md bg-chrome/80 px-1.5 py-0.5 text-[10px] font-semibold text-on-chrome backdrop-blur">
                      {formatShortDate(video.published)}
                    </span>
                  ) : null}
                </div>
                <p className="mt-2 line-clamp-2 px-1 font-display text-xs font-extrabold leading-snug tracking-tight text-ink sm:text-[13px]">
                  {video.title}
                </p>
              </a>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
