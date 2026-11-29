import type { Metadata } from "next";
import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, Wrench } from "lucide-react";
import YoutubeIcon from "@/components/icons/YoutubeIcon";
import AscendancyAvatar from "@/components/AscendancyAvatar";
import BuildsExplorer from "@/components/BuildsExplorer";
import { BuildCard, FarmRow, GuideCard, SectionTitle, ToolCard } from "@/components/Cards";
import { GAME_CLASSES } from "@/lib/classes";
import { getBuilds, getGame, getGames, getGuides, getLinks, getSite } from "@/lib/content";

type Params = { params: Promise<{ game: string }> };


export async function generateStaticParams() {
  return (await getGames()).map((game) => ({ game: game.slug }));
}

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const { game: slug } = await params;
  const game = await getGame(slug);
  if (!game) return { title: "Jogo não encontrado" };
  const title = `${game.name} — ${game.releaseLabel}`;
  return {
    title,
    description: game.description,
    alternates: {
      canonical: `/jogos/${slug}`,
    },
    openGraph: {
      title,
      description: game.description,
      url: `/jogos/${slug}`,
    },
  };
}

export default async function GamePage({ params }: Params) {
  const { game: slug } = await params;
  const game = await getGame(slug);
  if (!game) notFound();

  const site = await getSite();
  const builds = await getBuilds(game.slug);
  const guides = await getGuides(game.slug);
  const allLinks = await getLinks();
  const guideCards = guides.filter((guide) => guide.kind === "guia");
  const farms = guides.filter((guide) => guide.kind === "farm");
  const gameTools = allLinks.filter((item) => {
    const itemGame = item.game?.trim() || "Ambos";
    return itemGame === game.shortName || (itemGame === "Ambos" && (game.slug === "poe1" || game.slug === "poe2"));
  });
  const toolsHref =
    game.slug === "poe1" || game.slug === "poe2"
      ? `/ferramentas?jogo=${encodeURIComponent(game.shortName)}`
      : "/ferramentas";
  const classGroups = GAME_CLASSES[game.slug];

  if (game.status !== "ativo") {
    const totalAscendancies = classGroups?.reduce((sum, group) => sum + group.ascendancies.length, 0) ?? 0;

    return (
      <div>
        <section className="border-b border-ink/10 bg-canvas">
          <div className="mx-auto max-w-[1200px] px-5 py-12 sm:py-16">
            <div className="max-w-[820px]">
              <div className="flex flex-wrap items-center gap-2">
                <span className="badge badge-neutral">em breve</span>
                {game.releaseLabel ? <span className="badge badge-lime">{game.releaseLabel}</span> : null}
              </div>
              <h1 className="mt-4 font-display text-[clamp(2.4rem,5vw,3.75rem)] font-extrabold leading-[0.96] tracking-[-0.03em] text-ink">
                {game.name}
              </h1>
              <p className="mt-4 text-lg leading-relaxed text-body">{game.description}</p>

              <div className="card-soft mt-8 p-6">
                <p className="eyebrow">Previsão</p>
                <p className="mt-2 font-display text-2xl font-extrabold tracking-tight text-ink">
                  {game.releaseLabel}
                </p>
                <p className="mt-3 max-w-lg text-sm leading-relaxed text-body">
                  Assim que a temporada começar, você encontra aqui as builds, guias de farm e ferramentas
                  no mesmo formato dos outros jogos do canal.
                </p>
              </div>

              <div className="mt-8 flex flex-wrap gap-2.5 sm:gap-3">
                <Link href="/" className="btn btn-secondary">
                  <ArrowLeft className="h-4 w-4 shrink-0" aria-hidden="true" />
                  Voltar pra home
                </Link>
                <a href={site.youtube} target="_blank" rel="noreferrer" className="btn btn-primary">
                  <YoutubeIcon className="h-4 w-4 shrink-0" />
                  Acompanhar no canal
                </a>
                {gameTools.length > 0 ? (
                  <Link href={toolsHref} className="btn btn-tertiary">
                    <Wrench className="h-4 w-4 shrink-0" aria-hidden="true" />
                    Ferramentas de {game.shortName}
                  </Link>
                ) : null}
              </div>
            </div>
          </div>
        </section>

        {classGroups && classGroups.length > 0 ? (
          <section className="bg-canvas-soft py-12">
            <div className="mx-auto max-w-[1200px] px-5">
              <SectionTitle
                eyebrow="Classes & Ascendancies"
                title={`${classGroups.length} classes · ${totalAscendancies} ascendancies`}
                description={`Todas as classes e ascendancies já catalogadas para receber as builds de ${game.name}.`}
              />
              <div className="mt-7 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {classGroups.map((group) => (
                  <div key={group.label} className="card p-4">
                    <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-mute">
                      {group.label}
                    </p>
                    <div className="mt-3 flex flex-wrap gap-2">
                      {group.ascendancies.map((asc) => (
                        <span
                          key={asc}
                          className="inline-flex items-center gap-2 rounded-xl bg-canvas-soft px-2.5 py-1.5 text-xs font-semibold text-ink"
                        >
                          <AscendancyAvatar name={asc} game={game.slug} className="h-6 w-6" />
                          {asc}
                        </span>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </section>
        ) : null}

        {gameTools.length > 0 ? (
          <section className="border-t border-ink/10 bg-canvas py-12">
            <div className="mx-auto max-w-[1200px] px-5">
              <SectionTitle
                eyebrow="Já disponíveis"
                title={`Ferramentas para ${game.shortName}`}
                description="Databases, planners, filtros e overlays que já funcionam pro jogo."
                action={{ label: "Ver todas →", href: toolsHref }}
              />
              <div className="mt-7 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {gameTools.slice(0, 6).map((item) => (
                  <ToolCard key={item.name} item={item} />
                ))}
              </div>
            </div>
          </section>
        ) : null}
      </div>
    );
  }

  return (
    <div>
      <section className="border-b border-ink/10 bg-canvas">
        <div className="mx-auto max-w-[1200px] px-5 py-8 sm:py-12">
          <div className="flex flex-wrap items-center gap-2">
            {game.releaseLabel ? <span className="badge badge-lime">{game.releaseLabel}</span> : null}
            {game.releaseDate ? <span className="text-xs font-medium text-mute">{game.releaseDate}</span> : null}
          </div>
          <h1 className="mt-4 font-display text-[clamp(2.4rem,5vw,3.75rem)] font-extrabold leading-[0.96] tracking-[-0.03em] text-ink">
            {game.name}
          </h1>
          <p className="mt-3 max-w-2xl text-lg leading-relaxed text-body">{game.description}</p>
          <nav aria-label="Seções da página" className="mt-6 flex flex-wrap gap-2">
            <a href="#builds" className="btn btn-tertiary btn-sm">
              Builds ({builds.length})
            </a>
            {guideCards.length > 0 ? (
              <a href="#guias" className="btn btn-tertiary btn-sm">
                {site.guidesTitle || "Guias"} ({guideCards.length})
              </a>
            ) : null}
            {farms.length > 0 ? (
              <a href="#farms" className="btn btn-tertiary btn-sm">
                {site.farmsTitle || "FARMs"} ({farms.length})
              </a>
            ) : null}
            {gameTools.length > 0 ? (
              <Link href={toolsHref} className="btn btn-tertiary btn-sm">
                Ferramentas ({gameTools.length})
              </Link>
            ) : null}
          </nav>
        </div>
      </section>

      {/* Se ainda não houver builds mas já houver guias, mostra os guias primeiro */}
      {builds.length === 0 && guideCards.length > 0 ? (
        <section id="guias" className="scroll-mt-20 bg-canvas-soft py-12">
          <div className="mx-auto max-w-[1200px] px-5">
            <SectionTitle
              eyebrow={site.guidesEyebrow || "Fundamentos"}
              title={site.guidesTitle || "Guias"}
              description={site.guidesDescription || `Guias essenciais pra começar bem no ${game.shortName}.`}
            />
            <div className="mt-7 grid gap-4 md:grid-cols-2">
              {guideCards.map((guide) => (
                <GuideCard key={guide.slug} guide={guide} large />
              ))}
            </div>
          </div>
        </section>
      ) : null}

      <section id="builds" className="scroll-mt-20 bg-canvas-soft py-12">
        <div className="mx-auto max-w-[1200px] px-5">
          <SectionTitle
            eyebrow={game.releaseLabel || game.shortName}
            title={builds.length > 0 ? `${builds.length} builds disponíveis` : `Builds de ${game.shortName}`}
            description={
              builds.length > 0
                ? "Filtre por classe, tag ou busque pela skill que você quer jogar."
                : `As primeiras builds de ${game.name} chegam aqui em breve — todas as classes e ascendancies já estão prontas.`
            }
          />
          <div className="mt-7">
            {builds.length === 0 ? (
              classGroups && classGroups.length > 0 ? (
                <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                  {classGroups.map((group) => (
                    <div key={group.label} className="card p-4">
                      <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-mute">
                        {group.label}
                      </p>
                      <div className="mt-3 flex flex-wrap gap-2">
                        {group.ascendancies.map((asc) => (
                          <span
                            key={asc}
                            className="inline-flex items-center gap-2 rounded-xl bg-canvas-soft px-2.5 py-1.5 text-xs font-semibold text-ink"
                          >
                            <AscendancyAvatar name={asc} game={game.slug} className="h-6 w-6" />
                            {asc}
                          </span>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="card-soft p-8 text-center">
                  <p className="font-display text-lg font-bold text-ink">
                    Nenhuma build publicada ainda para {game.shortName}
                  </p>
                  <p className="mt-1 text-sm text-body">
                    Assim que o Malaka publicar as primeiras builds de {game.name}, elas aparecem aqui com filtro por classe e ascendancy.
                  </p>
                </div>
              )
            ) : (
              <Suspense
                fallback={
                  <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                    {builds.slice(0, 9).map((build) => (
                      <BuildCard key={build.slug} build={build} />
                    ))}
                  </div>
                }
              >
                <BuildsExplorer builds={builds} game={game.slug} />
              </Suspense>
            )}
          </div>
        </div>
      </section>

      {builds.length > 0 && guideCards.length > 0 ? (
        <section id="guias" className="scroll-mt-20 border-t border-ink/10 bg-canvas py-12">
          <div className="mx-auto max-w-[1200px] px-5">
            <SectionTitle
              eyebrow={site.guidesEyebrow || "Fundamentos"}
              title={site.guidesTitle || "Guias"}
              description={site.guidesDescription || `Guias essenciais pra começar bem no ${game.shortName}.`}
            />
            <div className="mt-7 grid gap-4 md:grid-cols-2">
              {guideCards.map((guide) => (
                <GuideCard key={guide.slug} guide={guide} large />
              ))}
            </div>
          </div>
        </section>
      ) : null}

      {farms.length > 0 ? (
        <section id="farms" className="scroll-mt-20 bg-canvas-soft py-12">
          <div className="mx-auto max-w-[1200px] px-5">
            <SectionTitle
              eyebrow={site.farmsEyebrow || "Economia"}
              title={site.farmsTitle || "FARMs que pagam"}
              description={site.farmsDescription || "Farms seguros e rentáveis pra evoluir no jogo."}
            />
            <div className="card mt-7 p-5">
              {farms.map((farm) => (
                <FarmRow key={farm.slug} guide={farm} />
              ))}
            </div>
          </div>
        </section>
      ) : null}

      {builds.length === 0 && gameTools.length > 0 ? (
        <section className="border-t border-ink/10 bg-canvas py-12">
          <div className="mx-auto max-w-[1200px] px-5">
            <SectionTitle
              eyebrow="Já disponíveis"
              title={`Ferramentas para ${game.shortName}`}
              description="Databases, planners, filtros e overlays que já funcionam pro jogo."
              action={{ label: "Ver todas →", href: toolsHref }}
            />
            <div className="mt-7 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {gameTools.slice(0, 6).map((item) => (
                <ToolCard key={item.name} item={item} />
              ))}
            </div>
          </div>
        </section>
      ) : null}
    </div>
  );
}
