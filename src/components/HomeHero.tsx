"use client";

import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { m } from "motion/react";
import DiscordIcon from "./icons/DiscordIcon";
import KickIcon from "./icons/KickIcon";
import TwitchIcon from "./icons/TwitchIcon";
import YoutubeIcon from "./icons/YoutubeIcon";
import { EASE_OUT_EXPO } from "./Motion";
import type { Game } from "@/lib/types";

export type GameHubCardData = {
  game: Game;
  logo?: string;
  buildsCount: number;
  guidesCount: number;
};

const GAME_LOGOS: Record<string, string> = {
  poe1: "/images/games/poe1-logo.png",
  poe2: "/images/games/poe2-logo.png",
  "hero-siege": "/images/games/hero-siege-logo.png",
};

const heroContainer = {
  hidden: {},
  show: {
    transition: {
      staggerChildren: 0.06,
      delayChildren: 0.02,
    },
  },
};

const heroItem = {
  hidden: { opacity: 0, y: 14 },
  show: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.42, ease: EASE_OUT_EXPO },
  },
};

const cardsContainer = {
  hidden: {},
  show: {
    transition: {
      staggerChildren: 0.08,
      delayChildren: 0.16,
    },
  },
};

const cardItem = {
  hidden: { opacity: 0, y: 18, scale: 0.98 },
  show: {
    opacity: 1,
    y: 0,
    scale: 1,
    transition: { duration: 0.44, ease: EASE_OUT_EXPO },
  },
};

export default function HomeHero({
  handle,
  heroTitle,
  heroText,
  youtubeUrl,
  twitchUrl,
  kickUrl,
  discordUrl,
  hubs,
}: {
  handle: string;
  heroTitle: string;
  heroText: string;
  youtubeUrl: string;
  twitchUrl: string;
  kickUrl?: string;
  discordUrl: string;
  hubs: GameHubCardData[];
}) {
  return (
    <section className="relative overflow-hidden border-b border-ink/10 bg-canvas-soft">
      {/* Glow ambiental sutil no topo */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-28 left-1/2 h-[380px] w-[760px] -translate-x-1/2 rounded-full bg-primary/15 blur-3xl"
      />

      <div className="relative mx-auto max-w-[1200px] px-5 pb-12 pt-10 sm:pb-16 sm:pt-16">
        <m.div
          variants={heroContainer}
          initial="hidden"
          animate="show"
          className="mx-auto max-w-3xl text-center"
        >
          <m.div variants={heroItem} className="inline-flex items-center justify-center">
            <span className="inline-flex items-center gap-2 rounded-full border border-ink/15 bg-canvas px-3.5 py-1.5 text-xs font-bold text-ink shadow-xs">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/images/malaka-profile.jpg"
                alt=""
                width={22}
                height={22}
                className="h-[22px] w-[22px] rounded-full object-cover ring-1 ring-primary"
              />
              {handle}
            </span>
          </m.div>

          <m.h1
            variants={heroItem}
            className="mt-5 font-display text-[clamp(2.4rem,6.4vw,4.4rem)] font-extrabold leading-[0.95] tracking-[-0.035em] text-ink"
          >
            {heroTitle}
          </m.h1>

          <m.p
            variants={heroItem}
            className="mx-auto mt-4 max-w-2xl text-base leading-relaxed text-body sm:text-lg"
          >
            {heroText}
          </m.p>

          {/* Botões principais: YouTube, Twitch, Kick e Discord */}
          <m.div
            variants={heroItem}
            className="mt-7 grid grid-cols-2 gap-2.5 sm:flex sm:flex-wrap sm:items-center sm:justify-center sm:gap-3"
          >
            <m.a
              whileHover={{ y: -2 }}
              whileTap={{ scale: 0.98 }}
              href={youtubeUrl}
              target="_blank"
              rel="noreferrer"
              className="btn btn-primary w-full px-4 sm:w-auto sm:px-6"
            >
              <YoutubeIcon className="h-4 w-4 shrink-0" />
              YouTube
            </m.a>
            <m.a
              whileHover={{ y: -2 }}
              whileTap={{ scale: 0.98 }}
              href={twitchUrl}
              target="_blank"
              rel="noreferrer"
              className="btn btn-secondary w-full px-4 sm:w-auto sm:px-6"
            >
              <TwitchIcon className="h-4 w-4 shrink-0 text-[#9146FF]" />
              Assistir na Twitch
            </m.a>
            {kickUrl ? (
              <m.a
                whileHover={{ y: -2 }}
                whileTap={{ scale: 0.98 }}
                href={kickUrl}
                target="_blank"
                rel="noreferrer"
                className="btn btn-secondary w-full px-4 sm:w-auto sm:px-6"
              >
                <KickIcon className="h-4 w-4 shrink-0 text-[#009916]" />
                Kick
              </m.a>
            ) : null}
            <m.a
              whileHover={{ y: -2 }}
              whileTap={{ scale: 0.98 }}
              href={discordUrl}
              target="_blank"
              rel="noreferrer"
              className="btn btn-discord w-full px-4 sm:w-auto sm:px-6"
            >
              <DiscordIcon className="h-[18px] w-[18px] shrink-0" />
              Entrar no Discord
            </m.a>
          </m.div>
        </m.div>

        {/* Faixa de Game Hubs com logo oficial dos jogos */}
        <m.div
          variants={cardsContainer}
          initial="hidden"
          animate="show"
          className="mt-10 grid gap-4 sm:mt-14 md:grid-cols-3"
        >
          {hubs.map(({ game, buildsCount, guidesCount }) => {
            const isActive = game.status === "ativo";
            const logoSrc = GAME_LOGOS[game.slug];

            return (
              <m.div key={game.slug} variants={cardItem} whileHover={{ y: -4 }} transition={{ duration: 0.2 }}>
                <Link
                  href={`/jogos/${game.slug}`}
                  className="card group flex h-full flex-col overflow-hidden p-2.5 transition-shadow duration-200 hover:ring-2 hover:ring-primary hover:shadow-[0_18px_40px_-18px_rgba(14,15,12,0.22)]"
                >
                  {/* Vitrine escura com a logo oficial do jogo */}
                  <div className="relative flex h-36 items-center justify-center overflow-hidden rounded-2xl bg-gradient-to-b from-[#1a1d17] via-[#121410] to-[#0b0d0a] px-6 py-5">
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_50%_40%,rgba(159,232,112,0.14),transparent_68%)] opacity-60 transition-opacity duration-300 group-hover:opacity-100"
                    />
                    <span
                      className={`badge absolute left-3 top-3 ${
                        isActive
                          ? "badge-lime-solid"
                          : "border border-white/15 bg-black/45 text-white/80 backdrop-blur"
                      }`}
                    >
                      {isActive ? "Ativo" : "Em breve"}
                    </span>
                    {logoSrc ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={logoSrc}
                        alt={game.name}
                        className="relative z-10 max-h-24 w-auto max-w-[82%] object-contain drop-shadow-[0_10px_22px_rgba(0,0,0,0.65)] transition-transform duration-300 group-hover:scale-105"
                      />
                    ) : (
                      <span className="relative z-10 font-display text-2xl font-extrabold text-white">
                        {game.name}
                      </span>
                    )}
                  </div>

                  {/* Infos do card */}
                  <div className="flex flex-1 flex-col justify-between px-3 pb-2.5 pt-4">
                    <div>
                      <div className="flex items-baseline justify-between gap-2">
                        <h2 className="font-display text-xl font-extrabold tracking-tight text-ink">
                          {game.name}
                        </h2>
                      </div>
                      {game.releaseLabel ? (
                        <p className="mt-1 text-xs font-semibold text-mute">{game.releaseLabel}</p>
                      ) : null}
                      <p className="mt-2 line-clamp-2 text-sm leading-relaxed text-body">
                        {game.description}
                      </p>
                    </div>

                    <div className="mt-4 flex items-center justify-between border-t border-ink/10 pt-3 text-xs font-semibold text-ink">
                      <span>
                        {isActive && (buildsCount > 0 || guidesCount > 0)
                          ? [
                              buildsCount > 0 ? `${buildsCount} ${buildsCount === 1 ? "build" : "builds"}` : "",
                              guidesCount > 0
                                ? `${guidesCount} ${guidesCount === 1 ? "guia/farm" : "guias e farms"}`
                                : "",
                            ]
                              .filter(Boolean)
                              .join(" · ")
                          : game.slug === "poe2"
                            ? "Classes 1.0 e ferramentas"
                            : `Acessar ${game.shortName}`}
                      </span>
                      <ArrowRight
                        className="h-4 w-4 text-mute transition-transform duration-200 group-hover:translate-x-1 group-hover:text-ink"
                        aria-hidden="true"
                      />
                    </div>
                  </div>
                </Link>
              </m.div>
            );
          })}
        </m.div>
      </div>
    </section>
  );
}
