import Link from "next/link";
import { ArrowRight } from "lucide-react";
import DiscordIcon from "@/components/icons/DiscordIcon";
import FacebookIcon from "@/components/icons/FacebookIcon";
import InstagramIcon from "@/components/icons/InstagramIcon";
import KickIcon from "@/components/icons/KickIcon";
import TwitchIcon from "@/components/icons/TwitchIcon";
import YoutubeIcon from "@/components/icons/YoutubeIcon";
import LatestVideosSection from "@/components/LatestVideosSection";
import LiveStreamSection from "@/components/LiveStreamSection";
import { Reveal, StaggerGroup, StaggerItem } from "@/components/Motion";
import {
  BuildRow,
  BuildWide,
  FarmRow,
  SectionTitle,
  ToolCard,
} from "@/components/Cards";
import { getBuilds, getGames, getGuides, getLinks, getSite } from "@/lib/content";
import { fetchLatestYoutubeVideos } from "@/lib/youtubeFeed";

export default async function HomePage() {
  const [site, games, allBuilds, allGuides, links, latestVideos] = await Promise.all([
    getSite(),
    getGames(),
    getBuilds(),
    getGuides(),
    getLinks(),
    fetchLatestYoutubeVideos(),
  ]);

  const activeGame = games.find((game) => game.status === "ativo") ?? games[0];
  const builds = allBuilds.filter((build) => build.game === activeGame.slug);
  const guides = allGuides.filter((guide) => guide.game === activeGame.slug);

  const featured = builds.filter((build) => build.featured);
  const lead = featured[0] ?? builds[0];
  const sideBuilds = [...featured.slice(1), ...builds.filter((build) => !build.featured)].slice(0, 4);
  const farms = guides.filter((guide) => guide.kind === "farm");

  const featuredTools = links.filter((item) => item.featured);
  const homeTools =
    featuredTools.length > 0
      ? featuredTools
      : [
          "vaal.tools",
          "Awakened PoE Trade",
          "poe.ninja — builds",
          "FilterBlade",
          "Exile Leveling",
          "poe.re",
        ]
          .map((name) => links.find((item) => item.name === name))
          .filter(Boolean);

  const twitchUrl = site.twitch || "https://www.twitch.tv/malakatv";
  const kickUrl = site.kick || "https://kick.com/malaka_tv";

  return (
    <div>
      {/* Hero + Game Hubs (estilo creator hub) */}
      <section className="border-b border-ink/10 bg-canvas-soft">
        <div className="mx-auto max-w-[1200px] px-5 pb-10 pt-8 sm:pb-14 sm:pt-14">
          <div className="hero-enter mx-auto max-w-3xl text-center">
            <div className="inline-flex flex-wrap items-center justify-center gap-2">
              <span className="inline-flex items-center gap-2 rounded-full border border-ink/15 bg-canvas px-3 py-1 text-xs font-bold text-ink">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src="/images/malaka-profile.jpg"
                  alt=""
                  width={20}
                  height={20}
                  className="h-5 w-5 rounded-full object-cover"
                />
                {site.handle}
              </span>
              {activeGame.releaseLabel ? (
                <span className="badge badge-lime">{activeGame.releaseLabel}</span>
              ) : null}
            </div>

            <h1 className="mt-5 font-display text-[clamp(2.35rem,6.2vw,4.35rem)] font-extrabold leading-[0.95] tracking-[-0.035em] text-ink">
              {site.heroTitle}
            </h1>
            <p className="mx-auto mt-4 max-w-2xl text-base leading-relaxed text-body sm:text-lg">
              {site.heroText}
            </p>

            {/* Botões principais: YouTube, Twitch, Kick e Discord */}
            <div className="mt-7 grid grid-cols-2 gap-2.5 sm:flex sm:flex-wrap sm:items-center sm:justify-center sm:gap-3">
              <a
                href={site.youtube}
                target="_blank"
                rel="noreferrer"
                className="btn btn-primary w-full px-4 sm:w-auto sm:px-6"
              >
                <YoutubeIcon className="h-4 w-4 shrink-0" />
                YouTube
              </a>
              <a
                href={twitchUrl}
                target="_blank"
                rel="noreferrer"
                className="btn btn-secondary w-full px-4 sm:w-auto sm:px-6"
              >
                <TwitchIcon className="h-4 w-4 shrink-0 text-[#9146FF]" />
                Assistir na Twitch
              </a>
              {kickUrl ? (
                <a
                  href={kickUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="btn btn-secondary w-full px-4 sm:w-auto sm:px-6"
                >
                  <KickIcon className="h-4 w-4 shrink-0 text-[#009916]" />
                  Kick
                </a>
              ) : null}
              <a
                href={site.discord}
                target="_blank"
                rel="noreferrer"
                className="btn btn-discord w-full px-4 sm:w-auto sm:px-6"
              >
                <DiscordIcon className="h-[18px] w-[18px] shrink-0" />
                Entrar no Discord
              </a>
            </div>
          </div>

          {/* Faixa de Game Hubs */}
          <div className="hero-enter mt-10 grid gap-3.5 sm:mt-12 md:grid-cols-3" style={{ animationDelay: "70ms" }}>
            {games.map((game) => {
              const isActive = game.status === "ativo";
              const gameBuildsCount = allBuilds.filter((b) => b.game === game.slug).length;
              const gameGuidesCount = allGuides.filter((g) => g.game === game.slug).length;
              return (
                <Link
                  key={game.slug}
                  href={`/jogos/${game.slug}`}
                  className="card group flex flex-col justify-between gap-4 p-5 transition-all duration-200 hover:-translate-y-0.5 hover:ring-2 hover:ring-primary hover:shadow-[0_12px_28px_-14px_rgba(14,15,12,0.14)]"
                >
                  <div>
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className={`badge ${isActive ? "badge-lime-solid" : "badge-neutral"}`}>
                        {isActive ? "Ativo" : "Em breve"}
                      </span>
                      {game.releaseLabel ? (
                        <span className="text-[11px] font-semibold text-mute">{game.releaseLabel}</span>
                      ) : null}
                    </div>
                    <h2 className="mt-3 font-display text-2xl font-extrabold tracking-tight text-ink">
                      {game.name}
                    </h2>
                    <p className="mt-1.5 line-clamp-2 text-sm leading-relaxed text-body">
                      {game.description}
                    </p>
                  </div>
                  <div className="flex items-center justify-between border-t border-ink/10 pt-3 text-xs font-semibold text-ink">
                    <span>
                      {isActive && (gameBuildsCount > 0 || gameGuidesCount > 0)
                        ? `${gameBuildsCount} builds · ${gameGuidesCount} guias e farms`
                        : game.slug === "poe2"
                          ? "Classes 1.0 e ferramentas"
                          : `Ver página de ${game.shortName}`}
                    </span>
                    <ArrowRight
                      className="h-4 w-4 text-mute transition-transform duration-150 group-hover:translate-x-0.5 group-hover:text-ink"
                      aria-hidden="true"
                    />
                  </div>
                </Link>
              );
            })}
          </div>
        </div>
      </section>

      {/* Live na Twitch + Chat (expande automaticamente quando ao vivo) */}
      <LiveStreamSection twitchUrl={twitchUrl} kickUrl={kickUrl} />

      {/* Últimos vídeos do YouTube (layout bento 1 grande + 4 menores) */}
      <LatestVideosSection initialVideos={latestVideos} youtubeUrl={site.youtube} builtAt={Date.now()} />

      {/* Builds em destaque */}
      {builds.length > 0 ? (
        <section className="border-t border-ink/10 bg-canvas py-10 sm:py-16">
          <div className="mx-auto max-w-[1200px] px-5">
            <SectionTitle
              eyebrow={site.buildsEyebrow || activeGame.releaseLabel || activeGame.shortName}
              title={site.buildsTitle || "Builds em destaque"}
              description={site.buildsDescription || "As que o Malaka indicou primeiro, com vídeo completo e resumo direto."}
              action={{ label: `Todas as ${builds.length} builds →`, href: `/jogos/${activeGame.slug}` }}
            />
            <Reveal className="mt-6 grid gap-4 sm:mt-8 lg:grid-cols-[1.45fr_1fr]">
              {lead ? <BuildWide build={lead} /> : null}
              <div className="flex min-w-0 flex-col gap-3">
                {sideBuilds.map((build) => (
                  <BuildRow key={build.slug} build={build} />
                ))}
              </div>
            </Reveal>
          </div>
        </section>
      ) : null}

      {/* Farms em destaque */}
      {farms.length > 0 ? (
        <section className="bg-canvas pb-10 sm:pb-16">
          <div className="mx-auto max-w-[1200px] px-5">
            <Reveal>
              <div className="card p-5 sm:p-7">
                <SectionTitle
                  eyebrow={site.farmsEyebrow || "Economia"}
                  title={site.farmsTitle || "FARMs que pagam"}
                  description={site.farmsDescription || "Farms seguros e rentáveis pra evoluir rápido."}
                  action={{ label: "Ver todos →", href: `/jogos/${activeGame.slug}#farms` }}
                />
                <div className="mt-3">
                  {farms.slice(0, 5).map((farm) => (
                    <FarmRow key={farm.slug} guide={farm} />
                  ))}
                </div>
              </div>
            </Reveal>
          </div>
        </section>
      ) : null}

      {/* Ferramentas */}
      <section className="border-t border-ink/10 bg-canvas-soft py-10 sm:py-16">
        <div className="mx-auto max-w-[1200px] px-5">
          <SectionTitle
            eyebrow={site.toolsEyebrow || "Ferramentas"}
            title={site.toolsTitle || "O que ele usa, explicado"}
            description={site.toolsDescription || "Planners, filtros, overlays e comunidade — cada site explicado e com link direto."}
            action={{ label: "Ver todas →", href: "/ferramentas" }}
          />
          <StaggerGroup className="mt-6 grid gap-4 sm:mt-8 sm:grid-cols-2 lg:grid-cols-3">
            {homeTools.map((item) => (
              <StaggerItem key={item!.name} className="flex min-w-0 [&>*]:w-full">
                <ToolCard item={item!} />
              </StaggerItem>
            ))}
          </StaggerGroup>
        </div>
      </section>

      {/* Comunidade / Discord + Redes + Links em destaque */}
      <section className="border-t border-ink/10 bg-canvas py-10 sm:py-16">
        <div className="mx-auto max-w-[1200px] px-5">
          <Reveal>
            <div className="card grid gap-6 p-5 sm:gap-8 sm:p-8 lg:grid-cols-[1.25fr_0.75fr]">
              <div className="min-w-0">
                <p className="eyebrow">Comunidade</p>
                <div className="mt-3 flex items-center gap-3">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src="/images/malaka-profile.jpg"
                    alt="Foto do canal MalakaTV"
                    width={56}
                    height={56}
                    className="h-14 w-14 rounded-full object-cover"
                  />
                  <div>
                    <p className="flex items-center gap-2 font-display text-3xl font-extrabold leading-none tracking-[-0.03em] text-ink sm:text-[2.25rem]">
                      Malaka
                      <span className="rounded-full bg-primary px-2.5 py-1 text-[13px] font-bold tracking-[0.04em] text-on-primary">
                        TV
                      </span>
                    </p>
                    <p className="mt-1 text-xs font-semibold text-mute">Ficou com dúvida na build? A galera tá no Discord.</p>
                  </div>
                </div>
                <p className="mt-4 max-w-xl text-[15px] leading-relaxed text-body">{site.bio}</p>
                <div className="mt-6 grid grid-cols-2 gap-2.5 sm:flex sm:flex-wrap sm:items-center sm:gap-3">
                  <a
                    href={site.discord}
                    target="_blank"
                    rel="noreferrer"
                    className="btn btn-discord w-full px-2.5 text-[13px] sm:w-auto sm:px-6 sm:text-[15px]"
                  >
                    <DiscordIcon className="h-[18px] w-[18px] shrink-0" />
                    Entrar no Discord
                  </a>
                  <a
                    href={site.youtube}
                    target="_blank"
                    rel="noreferrer"
                    className="btn btn-primary w-full px-2.5 text-[13px] sm:w-auto sm:px-6 sm:text-[15px]"
                  >
                    <YoutubeIcon className="h-4 w-4 shrink-0" />
                    Inscrever no canal
                  </a>
                </div>
                <div className="mt-6 flex flex-wrap gap-2">
                  {[
                    {
                      label: "Twitch",
                      href: twitchUrl,
                      icon: <TwitchIcon className="h-3.5 w-3.5 shrink-0 text-[#9146FF]" />,
                    },
                    {
                      label: "Kick",
                      href: kickUrl,
                      icon: <KickIcon className="h-3.5 w-3.5 shrink-0 text-[#009916]" />,
                    },
                    {
                      label: "Instagram",
                      href: site.instagram || "https://www.instagram.com/caio.malaka/",
                      icon: <InstagramIcon className="h-3.5 w-3.5 shrink-0 text-[#E1306C]" />,
                    },
                    {
                      label: "Facebook",
                      href: site.facebook || "https://www.facebook.com/caio.malaka.tv/",
                      icon: <FacebookIcon className="h-3.5 w-3.5 shrink-0 text-[#1877F2]" />,
                    },
                  ].map((social) => (
                    <a
                      key={social.label}
                      href={social.href}
                      target="_blank"
                      rel="noreferrer"
                      className="badge badge-neutral bg-canvas-soft px-3.5 py-1.5 text-xs text-ink transition-colors hover:bg-primary-pale"
                    >
                      {social.icon}
                      {social.label}
                    </a>
                  ))}
                </div>
              </div>

              <div className="card-soft min-w-0 p-5">
                <p className="eyebrow">Links em destaque</p>
                <ul className="mt-3 divide-y divide-ink/10">
                  {site.spotlights.map((spotlight) => (
                    <li key={spotlight.label}>
                      <a
                        href={spotlight.url}
                        target="_blank"
                        rel="noreferrer"
                        className="group flex items-baseline justify-between gap-3 py-3"
                      >
                        <span className="text-sm font-semibold text-ink group-hover:underline">
                          {spotlight.label}
                        </span>
                        <span className="text-sm text-mute">↗</span>
                      </a>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </Reveal>
        </div>
      </section>
    </div>
  );
}
