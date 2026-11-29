"use client";

import { useEffect, useState } from "react";
import { ExternalLink, MessageSquare, MessageSquareOff, Radio, Tv, X } from "lucide-react";
import KickIcon from "./icons/KickIcon";
import TwitchIcon from "./icons/TwitchIcon";

type LiveStatus = {
  live: boolean;
  channel: string;
  title: string;
  game: string;
  uptime: string;
};

function extractTwitchChannel(url?: string): string {
  if (!url) return "malakatv";
  try {
    const parsed = new URL(url);
    const segment = parsed.pathname.split("/").filter(Boolean)[0];
    return segment || "malakatv";
  } catch {
    return "malakatv";
  }
}

const LIVE_CACHE_KEY = "malakatv_live_status_v1";
const LIVE_CACHE_TTL_MS = 2 * 60 * 1000;

async function fetchTextDirect(url: string): Promise<string> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 5000);
  try {
    const res = await fetch(url, { signal: controller.signal });
    if (!res.ok) return "";
    return (await res.text()).trim();
  } catch {
    return "";
  } finally {
    clearTimeout(timer);
  }
}

async function checkTwitchLiveDirect(channel: string): Promise<LiveStatus> {
  try {
    const cachedRaw = sessionStorage.getItem(LIVE_CACHE_KEY);
    if (cachedRaw) {
      const cached = JSON.parse(cachedRaw) as { at: number; data: LiveStatus };
      if (cached.data?.channel === channel && Date.now() - cached.at < LIVE_CACHE_TTL_MS) {
        return cached.data;
      }
    }
  } catch {
    // sessionStorage indisponível
  }

  const uptime = await fetchTextDirect(`https://decapi.me/twitch/uptime/${encodeURIComponent(channel)}`);
  const lower = uptime.toLowerCase();
  const isLive =
    Boolean(uptime) &&
    !lower.includes("offline") &&
    !lower.includes("error") &&
    !lower.includes("not found");

  let result: LiveStatus = { live: false, channel, title: "", game: "", uptime: "" };

  if (isLive) {
    const [title, game] = await Promise.all([
      fetchTextDirect(`https://decapi.me/twitch/title/${encodeURIComponent(channel)}`),
      fetchTextDirect(`https://decapi.me/twitch/game/${encodeURIComponent(channel)}`),
    ]);
    result = {
      live: true,
      channel,
      title: title.toLowerCase().includes("error") ? "" : title,
      game: game.toLowerCase().includes("error") ? "" : game,
      uptime,
    };
  }

  try {
    sessionStorage.setItem(LIVE_CACHE_KEY, JSON.stringify({ at: Date.now(), data: result }));
  } catch {
    // ignora erro de quota
  }

  return result;
}

export default function LiveStreamSection({
  twitchUrl,
  kickUrl,
}: {
  twitchUrl: string;
  kickUrl?: string;
}) {
  const channel = extractTwitchChannel(twitchUrl);
  const [status, setStatus] = useState<LiveStatus | null>(null);
  const [parentHost, setParentHost] = useState("");
  const [playerOpen, setPlayerOpen] = useState(true);
  const [chatOpen, setChatOpen] = useState(true);
  const [isDark, setIsDark] = useState(false);

  useEffect(() => {
    setParentHost(window.location.hostname || "localhost");

    const syncTheme = () => {
      setIsDark(document.documentElement.classList.contains("dark"));
    };
    syncTheme();

    const observer = new MutationObserver(syncTheme);
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });

    let active = true;
    checkTwitchLiveDirect(channel)
      .then((data) => {
        if (active) setStatus(data);
      })
      .catch(() => {
        if (active) setStatus({ live: false, channel, title: "", game: "", uptime: "" });
      });

    return () => {
      active = false;
      observer.disconnect();
    };
  }, [channel]);

  const isLive = Boolean(status?.live);
  const showEmbed = Boolean(parentHost) && playerOpen;
  const activeChannel = status?.channel || channel;

  const playerSrc = parentHost
    ? `https://player.twitch.tv/?channel=${encodeURIComponent(activeChannel)}&parent=${encodeURIComponent(parentHost)}&muted=true`
    : "";
  const chatSrc = parentHost
    ? `https://www.twitch.tv/embed/${encodeURIComponent(activeChannel)}/chat?parent=${encodeURIComponent(parentHost)}${isDark ? "&darkpopout" : ""}`
    : "";

  return (
    <section className="bg-canvas py-10 sm:py-14">
      <div className="mx-auto max-w-[1200px] px-5">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              {isLive ? (
                <span className="inline-flex items-center gap-1.5 rounded-full bg-red-600 px-3 py-1 text-[11px] font-extrabold uppercase tracking-[0.12em] text-white">
                  <span className="h-2 w-2 animate-pulse rounded-full bg-white" />
                  Ao vivo agora
                </span>
              ) : (
                <p className="eyebrow">Ao vivo</p>
              )}
              {isLive && status?.game ? (
                <span className="badge badge-lime">{status.game}</span>
              ) : null}
            </div>
            <h2 className="mt-2 font-display text-[1.75rem] font-extrabold leading-[1.05] tracking-[-0.02em] text-ink sm:text-[2.25rem]">
              {isLive ? "Live na Twitch" : "Acompanhe as lives"}
            </h2>
            {isLive && status?.title ? (
              <p className="mt-1.5 max-w-2xl text-sm leading-relaxed text-body sm:text-[15px]">
                {status.title}
              </p>
            ) : null}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {showEmbed ? (
              <>
                <button
                  type="button"
                  onClick={() => setChatOpen((prev) => !prev)}
                  className="btn btn-tertiary btn-sm"
                >
                  {chatOpen ? (
                    <>
                      <MessageSquareOff className="h-3.5 w-3.5" aria-hidden="true" />
                      Ocultar chat
                    </>
                  ) : (
                    <>
                      <MessageSquare className="h-3.5 w-3.5" aria-hidden="true" />
                      Mostrar chat
                    </>
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => setPlayerOpen(false)}
                  className="btn btn-tertiary btn-sm"
                >
                  <X className="h-3.5 w-3.5" aria-hidden="true" />
                  Fechar player
                </button>
              </>
            ) : null}
            <a
              href={twitchUrl}
              target="_blank"
              rel="noreferrer"
              className="btn btn-tertiary btn-sm"
            >
              <TwitchIcon className="h-3.5 w-3.5 text-[#9146FF]" />
              Abrir na Twitch
              <ExternalLink className="h-3 w-3 opacity-65" aria-hidden="true" />
            </a>
            {kickUrl ? (
              <a
                href={kickUrl}
                target="_blank"
                rel="noreferrer"
                className="btn btn-tertiary btn-sm"
              >
                <KickIcon className="h-3.5 w-3.5 text-[#009916]" />
                Kick
                <ExternalLink className="h-3 w-3 opacity-65" aria-hidden="true" />
              </a>
            ) : null}
          </div>
        </div>

        {showEmbed ? (
          <div
            className={`card mt-5 overflow-hidden p-2 sm:p-2.5 ${
              chatOpen ? "grid gap-2.5 lg:grid-cols-[1fr_340px]" : ""
            }`}
          >
            <div className="aspect-video w-full overflow-hidden rounded-2xl bg-chrome lg:aspect-auto lg:h-[520px]">
              <iframe
                src={playerSrc}
                title={`Live de ${activeChannel} na Twitch`}
                allowFullScreen
                className="h-full w-full border-0"
              />
            </div>

            {chatOpen ? (
              <div className="h-[420px] w-full overflow-hidden rounded-2xl border border-ink/10 bg-canvas-soft lg:h-[520px]">
                <iframe
                  src={chatSrc}
                  title={`Chat da live de ${activeChannel}`}
                  className="h-full w-full border-0"
                />
              </div>
            ) : null}
          </div>
        ) : (
          <div className="card-soft mt-5 flex flex-col items-start justify-between gap-4 p-5 sm:flex-row sm:items-center sm:p-6">
            <div className="flex items-start gap-3.5">
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-canvas text-ink ring-1 ring-ink/10">
                <Radio className={`h-5 w-5 ${isLive ? "text-red-500" : "text-mute"}`} aria-hidden="true" />
              </span>
              <div>
                <p className="font-display text-base font-extrabold tracking-tight text-ink">
                  {isLive ? "Live em andamento na Twitch" : "Player minimizado"}
                </p>
                <p className="mt-0.5 text-sm text-body">
                  Clique ao lado pra reabrir o player da Twitch com chat direto aqui na página.
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setPlayerOpen(true)}
              className="btn btn-secondary btn-sm shrink-0"
            >
              <Tv className="h-3.5 w-3.5" aria-hidden="true" />
              Abrir player e chat
            </button>
          </div>
        )}
      </div>
    </section>
  );
}
