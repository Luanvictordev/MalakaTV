import DiscordIcon from "@/components/icons/DiscordIcon";
import FacebookIcon from "@/components/icons/FacebookIcon";
import InstagramIcon from "@/components/icons/InstagramIcon";
import KickIcon from "@/components/icons/KickIcon";
import TwitchIcon from "@/components/icons/TwitchIcon";
import YoutubeIcon from "@/components/icons/YoutubeIcon";
import HomeHero from "@/components/HomeHero";
import LatestVideosSection from "@/components/LatestVideosSection";
import LiveStreamSection from "@/components/LiveStreamSection";
import { Reveal } from "@/components/Motion";
import { getBuilds, getGames, getGuides, getSite } from "@/lib/content";
import { fetchLatestYoutubeVideos } from "@/lib/youtubeFeed";

export default async function HomePage() {
  const [site, games, allBuilds, allGuides, latestVideos] = await Promise.all([
    getSite(),
    getGames(),
    getBuilds(),
    getGuides(),
    fetchLatestYoutubeVideos(),
  ]);

  const twitchUrl = site.twitch || "https://www.twitch.tv/malakatv";
  const kickUrl = site.kick || "https://kick.com/malaka_tv";

  const hubs = games.map((game) => ({
    game,
    buildsCount: allBuilds.filter((b) => b.game === game.slug).length,
    guidesCount: allGuides.filter((g) => g.game === game.slug).length,
  }));

  return (
    <div>
      {/* Hero + Game Hubs com logo oficial dos jogos e animações Motion */}
      <HomeHero
        handle={site.handle}
        heroTitle={site.heroTitle}
        heroText={site.heroText}
        youtubeUrl={site.youtube}
        twitchUrl={twitchUrl}
        kickUrl={kickUrl}
        discordUrl={site.discord}
        hubs={hubs}
      />

      {/* Live na Twitch + Chat (expande automaticamente quando ao vivo) */}
      <Reveal>
        <LiveStreamSection twitchUrl={twitchUrl} kickUrl={kickUrl} />
      </Reveal>

      {/* Últimos vídeos do YouTube (layout bento 1 grande + 4 menores) */}
      <Reveal>
        <LatestVideosSection initialVideos={latestVideos} youtubeUrl={site.youtube} builtAt={Date.now()} />
      </Reveal>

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
                    <p className="mt-1 text-xs font-semibold text-mute">
                      Ficou com dúvida na build? A galera tá no Discord.
                    </p>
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
