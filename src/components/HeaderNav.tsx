"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { BookOpen, ChevronDown, Coins, Compass, Menu, Swords, Wrench, X } from "lucide-react";
import { AnimatePresence, m } from "motion/react";
import GlobalSearch, { type SearchItem } from "./GlobalSearch";
import DiscordIcon from "./icons/DiscordIcon";
import YoutubeIcon from "./icons/YoutubeIcon";
import { EASE_OUT_EXPO } from "./Motion";
import ThemeToggle from "./ThemeToggle";
import type { Game } from "@/lib/types";

export type GameNavCounts = Record<
  string,
  { builds: number; guias: number; farms: number; tools: number }
>;

export default function HeaderNav({
  games,
  gameCounts = {},
  discord,
  youtube,
  handle,
  searchItems = [],
}: {
  games: Game[];
  gameCounts?: GameNavCounts;
  discord: string;
  youtube: string;
  handle: string;
  searchItems?: SearchItem[];
}) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [hoveredGame, setHoveredGame] = useState<string | null>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const menuButtonRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    setOpen(false);
    setHoveredGame(null);
  }, [pathname]);

  useEffect(() => {
    if (!open && !hoveredGame) return;

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setOpen(false);
        setHoveredGame(null);
        menuButtonRef.current?.focus();
      }
    };
    const onPointerDown = (event: PointerEvent) => {
      const header = menuRef.current?.closest("header");
      if (header && !header.contains(event.target as Node)) {
        setOpen(false);
      }
    };

    document.addEventListener("keydown", onKeyDown);
    document.addEventListener("pointerdown", onPointerDown);
    return () => {
      document.removeEventListener("keydown", onKeyDown);
      document.removeEventListener("pointerdown", onPointerDown);
    };
  }, [open, hoveredGame]);

  const isActive = (href: string) => pathname === href || pathname.startsWith(`${href}/`);

  const linkClass = (href: string, muted = false) =>
    `text-sm font-semibold transition-colors ${
      isActive(href)
        ? "text-primary"
        : muted
          ? "text-on-chrome/50 hover:text-primary"
          : "text-on-chrome/80 hover:text-primary"
    }`;

  return (
    <>
      <nav aria-label="Navegação principal" className="hidden items-center gap-x-5 md:flex">
        {games.map((game) => {
          const href = `/jogos/${game.slug}`;
          const active = isActive(href);
          const soon = game.status !== "ativo";
          const counts = gameCounts[game.slug] ?? { builds: 0, guias: 0, farms: 0, tools: 0 };
          const dropdownOpen = hoveredGame === game.slug;
          const toolsHref =
            game.slug === "poe1" || game.slug === "poe2"
              ? `/ferramentas?jogo=${encodeURIComponent(game.shortName)}`
              : "/ferramentas";

          const dropdownItems = soon
            ? [
                {
                  href,
                  label: game.slug === "poe2" ? "Classes 1.0 e prévia" : "Página do jogo",
                  description: game.releaseLabel || "Em breve",
                  count: null as number | null,
                  icon: <Compass className="h-4 w-4 text-primary" aria-hidden="true" />,
                },
                ...(counts.tools > 0
                  ? [
                      {
                        href: toolsHref,
                        label: `Ferramentas de ${game.shortName}`,
                        description: "Databases, planners e overlays",
                        count: counts.tools,
                        icon: <Wrench className="h-4 w-4 text-primary" aria-hidden="true" />,
                      },
                    ]
                  : []),
              ]
            : [
                {
                  href: `${href}#builds`,
                  label: "Builds",
                  description: "League starters e endgame",
                  count: counts.builds,
                  icon: <Swords className="h-4 w-4 text-primary" aria-hidden="true" />,
                },
                ...(counts.guias > 0
                  ? [
                      {
                        href: `${href}#guias`,
                        label: "Guias",
                        description: "Atos, fundamentos e dicas",
                        count: counts.guias,
                        icon: <BookOpen className="h-4 w-4 text-primary" aria-hidden="true" />,
                      },
                    ]
                  : []),
                ...(counts.farms > 0
                  ? [
                      {
                        href: `${href}#farms`,
                        label: "FARMs",
                        description: "Estratégias de economia e atlas",
                        count: counts.farms,
                        icon: <Coins className="h-4 w-4 text-primary" aria-hidden="true" />,
                      },
                    ]
                  : []),
                ...(counts.tools > 0
                  ? [
                      {
                        href: toolsHref,
                        label: "Ferramentas",
                        description: `Sites e overlays de ${game.shortName}`,
                        count: counts.tools,
                        icon: <Wrench className="h-4 w-4 text-primary" aria-hidden="true" />,
                      },
                    ]
                  : []),
              ];

          return (
            <div
              key={game.slug}
              className="relative"
              onMouseEnter={() => setHoveredGame(game.slug)}
              onMouseLeave={() => setHoveredGame((current) => (current === game.slug ? null : current))}
              onFocus={() => setHoveredGame(game.slug)}
              onBlur={(event) => {
                if (!event.currentTarget.contains(event.relatedTarget as Node | null)) {
                  setHoveredGame((current) => (current === game.slug ? null : current));
                }
              }}
            >
              <Link
                href={href}
                aria-current={active ? "page" : undefined}
                aria-expanded={dropdownOpen}
                title={soon ? `${game.name} — ${game.releaseLabel}` : game.name}
                className={`relative flex items-center gap-1 py-1 ${linkClass(href, soon)}`}
              >
                <span>{game.shortName}</span>
                {soon ? (
                  <span className="ml-0.5 rounded-full border border-on-chrome/20 px-2 py-0.5 text-[9px] font-semibold uppercase tracking-[0.1em] text-on-chrome/50">
                    em breve
                  </span>
                ) : null}
                <ChevronDown
                  className={`h-3.5 w-3.5 opacity-65 transition-transform duration-150 ${
                    dropdownOpen ? "rotate-180 opacity-100" : ""
                  }`}
                  aria-hidden="true"
                />
                {active ? (
                  <m.span
                    layoutId="header-nav-active"
                    transition={{ duration: 0.22, ease: EASE_OUT_EXPO }}
                    className="absolute inset-x-0 -bottom-1 h-0.5 rounded-full bg-primary"
                  />
                ) : null}
              </Link>

              <AnimatePresence>
                {dropdownOpen ? (
                  <m.div
                    key={`dropdown-${game.slug}`}
                    initial={{ opacity: 0, y: 6, scale: 0.98 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: 4, scale: 0.98 }}
                    transition={{ duration: 0.16, ease: EASE_OUT_EXPO }}
                    className="absolute left-0 top-full z-50 w-64 pt-2.5"
                  >
                    <div className="overflow-hidden rounded-2xl border border-on-chrome/15 bg-chrome p-2 shadow-[0_20px_50px_-15px_rgba(0,0,0,0.65)]">
                      <div className="border-b border-on-chrome/10 px-3 py-2">
                        <p className="font-display text-xs font-extrabold tracking-tight text-on-chrome">
                          {game.name}
                        </p>
                        {game.releaseLabel ? (
                          <p className="mt-0.5 text-[11px] text-on-chrome/60">{game.releaseLabel}</p>
                        ) : null}
                      </div>
                      <ul className="mt-1 space-y-0.5">
                        {dropdownItems.map((item) => (
                          <li key={item.href}>
                            <Link
                              href={item.href}
                              onClick={() => setHoveredGame(null)}
                              className="group flex items-center gap-3 rounded-xl px-3 py-2 text-left transition-colors hover:bg-on-chrome/10"
                            >
                              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-on-chrome/10 transition-colors group-hover:bg-primary/15">
                                {item.icon}
                              </span>
                              <div className="min-w-0 flex-1">
                                <div className="flex items-center justify-between gap-2">
                                  <span className="text-xs font-bold text-on-chrome group-hover:text-primary">
                                    {item.label}
                                  </span>
                                  {item.count !== null ? (
                                    <span className="rounded-full bg-on-chrome/10 px-1.5 py-0.5 text-[10px] font-bold text-on-chrome/70">
                                      {item.count}
                                    </span>
                                  ) : null}
                                </div>
                                <p className="truncate text-[11px] text-on-chrome/55">{item.description}</p>
                              </div>
                            </Link>
                          </li>
                        ))}
                      </ul>
                    </div>
                  </m.div>
                ) : null}
              </AnimatePresence>
            </div>
          );
        })}
        <Link
          href="/ferramentas"
          aria-current={isActive("/ferramentas") ? "page" : undefined}
          className={`relative py-1 ${linkClass("/ferramentas")}`}
        >
          Ferramentas
          {isActive("/ferramentas") ? (
            <m.span
              layoutId="header-nav-active"
              transition={{ duration: 0.22, ease: EASE_OUT_EXPO }}
              className="absolute inset-x-0 -bottom-1 h-0.5 rounded-full bg-primary"
            />
          ) : null}
        </Link>
      </nav>

      <div className="ml-auto flex items-center gap-2">
        <GlobalSearch items={searchItems} />
        <ThemeToggle />
        <a
          href={discord}
          target="_blank"
          rel="noreferrer"
          aria-label="Entrar no Discord do Malaka"
          title="Discord do Malaka"
          className="flex h-9 w-9 items-center justify-center rounded-full bg-on-chrome/10 text-on-chrome/80 transition-colors hover:bg-primary hover:text-on-primary"
        >
          <DiscordIcon className="h-4 w-4" />
        </a>
        <a href={youtube} target="_blank" rel="noreferrer" className="btn btn-primary btn-sm hidden sm:inline-flex">
          <YoutubeIcon className="h-4 w-4" />
          {handle}
        </a>
        <button
          ref={menuButtonRef}
          type="button"
          onClick={() => setOpen((current) => !current)}
          aria-expanded={open}
          aria-label={open ? "Fechar menu" : "Abrir menu"}
          className="flex h-9 w-9 items-center justify-center rounded-full bg-on-chrome/10 text-on-chrome transition-colors hover:bg-on-chrome/20 md:hidden"
        >
          {open ? <X className="h-4 w-4" aria-hidden="true" /> : <Menu className="h-4 w-4" aria-hidden="true" />}
        </button>
      </div>

      <AnimatePresence initial={false}>
        {open ? (
          <m.div
            key="mobile-menu"
            ref={menuRef}
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.2, ease: EASE_OUT_EXPO }}
            className="basis-full overflow-hidden border-t border-on-chrome/10 md:hidden"
          >
            <nav aria-label="Menu mobile" className="flex flex-col gap-1.5 pb-1 pt-3">
              {games.map((game) => {
                const href = `/jogos/${game.slug}`;
                const soon = game.status !== "ativo";
                const counts = gameCounts[game.slug] ?? { builds: 0, guias: 0, farms: 0, tools: 0 };
                return (
                  <div key={game.slug} className="rounded-xl">
                    <Link
                      href={href}
                      onClick={() => setOpen(false)}
                      aria-current={isActive(href) ? "page" : undefined}
                      className={`flex items-center justify-between rounded-xl px-3 py-2.5 ${linkClass(href, soon)}`}
                    >
                      <span>{game.name}</span>
                      {soon ? (
                        <span className="rounded-full border border-on-chrome/20 px-2 py-0.5 text-[9px] font-semibold uppercase tracking-[0.1em] text-on-chrome/50">
                          em breve
                        </span>
                      ) : null}
                    </Link>
                    {!soon ? (
                      <div className="flex flex-wrap gap-1.5 px-3 pb-2">
                        <Link
                          href={`${href}#builds`}
                          onClick={() => setOpen(false)}
                          className="rounded-full bg-on-chrome/10 px-2.5 py-1 text-[11px] font-semibold text-on-chrome/80 hover:text-primary"
                        >
                          Builds ({counts.builds})
                        </Link>
                        {counts.guias > 0 ? (
                          <Link
                            href={`${href}#guias`}
                            onClick={() => setOpen(false)}
                            className="rounded-full bg-on-chrome/10 px-2.5 py-1 text-[11px] font-semibold text-on-chrome/80 hover:text-primary"
                          >
                            Guias ({counts.guias})
                          </Link>
                        ) : null}
                        {counts.farms > 0 ? (
                          <Link
                            href={`${href}#farms`}
                            onClick={() => setOpen(false)}
                            className="rounded-full bg-on-chrome/10 px-2.5 py-1 text-[11px] font-semibold text-on-chrome/80 hover:text-primary"
                          >
                            FARMs ({counts.farms})
                          </Link>
                        ) : null}
                      </div>
                    ) : null}
                  </div>
                );
              })}
              <Link
                href="/ferramentas"
                onClick={() => setOpen(false)}
                aria-current={isActive("/ferramentas") ? "page" : undefined}
                className={`rounded-xl px-3 py-2.5 ${linkClass("/ferramentas")}`}
              >
                Ferramentas
              </Link>
              <a
                href={youtube}
                target="_blank"
                rel="noreferrer"
                onClick={() => setOpen(false)}
                className="btn btn-primary btn-sm mt-1.5 w-full sm:hidden"
              >
                <YoutubeIcon className="h-4 w-4" />
                {handle}
              </a>
            </nav>
          </m.div>
        ) : null}
      </AnimatePresence>
    </>
  );
}
