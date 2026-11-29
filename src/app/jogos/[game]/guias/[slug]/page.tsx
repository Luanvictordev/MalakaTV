import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ExternalLink } from "lucide-react";
import CopyLinkButton from "@/components/CopyLinkButton";
import YoutubeIcon from "@/components/icons/YoutubeIcon";
import { GuideCard } from "@/components/Cards";
import SetupNotes from "@/components/SetupNotes";
import ZoomableImage from "@/components/ZoomableImage";
import { getGame, getGuide, getGuides, getSite, youtubeThumb, youtubeWatch } from "@/lib/content";
import { SITE_URL } from "@/lib/seo";

type Params = { params: Promise<{ game: string; slug: string }> };

export async function generateStaticParams() {
  return (await getGuides())
    .filter((guide) => guide.kind === "guia" && Boolean(guide.setupNotes?.trim()))
    .map((guide) => ({ game: guide.game, slug: guide.slug }));
}

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const { game: gameSlug, slug } = await params;
  const guide = await getGuide(slug, gameSlug);
  if (!guide || guide.kind !== "guia" || !guide.setupNotes?.trim()) {
    return { title: "Guia não encontrado" };
  }
  const game = (await getGame(guide.game)) ?? (await getGame(gameSlug));
  const description = guide.note || `${guide.title} — guia de ${game?.name ?? "ARPG"}.`;
  const thumb = guide.image || (guide.videoId ? youtubeThumb(guide.videoId) : undefined);

  return {
    title: guide.title,
    description,
    alternates: {
      canonical: `/jogos/${guide.game}/guias/${guide.slug}`,
    },
    openGraph: {
      title: guide.title,
      description,
      type: "article",
      url: `/jogos/${guide.game}/guias/${guide.slug}`,
      images: thumb ? [thumb] : undefined,
    },
    twitter: {
      card: "summary_large_image",
      images: thumb ? [thumb] : undefined,
    },
  };
}

export default async function GuideDetailPage({ params }: Params) {
  const { game: gameSlug, slug } = await params;
  const guide = await getGuide(slug, gameSlug);
  if (!guide || guide.kind !== "guia" || !guide.setupNotes?.trim()) notFound();

  const game = (await getGame(guide.game)) ?? (await getGame(gameSlug));
  const site = await getSite();
  const otherGuides = (await getGuides(guide.game))
    .filter((item) => item.kind === "guia" && item.slug !== guide.slug)
    .slice(0, 4);

  const isPoe1 = guide.game === "poe1";
  const leagueBadge =
    game?.releaseLabel ||
    (isPoe1 && site.leaguePatch ? `${site.leaguePatch} · ${site.leagueName}` : game?.shortName ?? "");
  const pageUrl = `${SITE_URL}/jogos/${guide.game}/guias/${guide.slug}`;
  const thumbUrl = guide.image || (guide.videoId ? youtubeThumb(guide.videoId) : undefined);

  const jsonLd = [
    {
      "@context": "https://schema.org",
      "@type": "BreadcrumbList",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: "Início", item: SITE_URL },
        {
          "@type": "ListItem",
          position: 2,
          name: game?.shortName ?? gameSlug,
          item: `${SITE_URL}/jogos/${game?.slug ?? gameSlug}`,
        },
        { "@type": "ListItem", position: 3, name: guide.title, item: pageUrl },
      ],
    },
    ...(guide.videoId
      ? [
          {
            "@context": "https://schema.org",
            "@type": "VideoObject",
            name: guide.videoTitle || guide.title,
            description: guide.note || `${guide.title} — ${game?.name ?? "ARPG"}.`,
            thumbnailUrl: thumbUrl ? [thumbUrl] : undefined,
            embedUrl: `https://www.youtube-nocookie.com/embed/${guide.videoId}`,
            contentUrl: youtubeWatch(guide.videoId),
          },
        ]
      : []),
  ];

  return (
    <div className="bg-canvas">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <div className="mx-auto max-w-[920px] px-5 pb-24 pt-6 sm:py-10">
        <div className="flex flex-wrap items-center gap-1.5 text-xs font-medium text-mute">
          <Link href={`/jogos/${game?.slug ?? gameSlug}`} className="hover:text-ink">
            {game?.shortName ?? gameSlug}
          </Link>
          <span>/</span>
          <Link href={`/jogos/${game?.slug ?? gameSlug}#guias`} className="uppercase tracking-[0.12em] hover:text-ink">
            Guias
          </Link>
        </div>

        <header className="mt-4 flex flex-col gap-4 lg:flex-row lg:flex-wrap lg:items-end lg:justify-between">
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              {guide.metric ? <span className="badge badge-lime-solid">{guide.metric}</span> : null}
              {leagueBadge ? <span className="badge badge-neutral">{leagueBadge}</span> : null}
            </div>
            <h1 className="mt-3 font-display text-[clamp(1.85rem,4.5vw,2.9rem)] font-extrabold leading-[1.02] tracking-[-0.03em] text-ink">
              {guide.title}
            </h1>
          </div>

          <div className="grid grid-cols-2 gap-2 sm:flex sm:flex-wrap sm:items-center sm:gap-2.5">
            {guide.videoId ? (
              <a
                href={youtubeWatch(guide.videoId)}
                target="_blank"
                rel="noreferrer"
                className="btn btn-primary w-full px-3 sm:w-auto sm:px-6"
              >
                <YoutubeIcon className="h-4 w-4 shrink-0" />
                Abrir no YouTube
                <ExternalLink className="h-3.5 w-3.5 shrink-0 opacity-75" aria-hidden="true" />
              </a>
            ) : null}
            <CopyLinkButton variant="tertiary" className="w-full px-3 sm:w-auto sm:px-6" />
          </div>
        </header>

        {guide.note ? (
          <p className="mt-4 max-w-2xl whitespace-pre-line break-words text-lg leading-relaxed text-body">
            {guide.note}
          </p>
        ) : null}

        {guide.videoId ? (
          <div className="card mt-7 overflow-hidden p-2.5">
            <div className="aspect-video overflow-hidden rounded-2xl bg-chrome">
              <iframe
                className="h-full w-full"
                src={`https://www.youtube-nocookie.com/embed/${guide.videoId}`}
                title={guide.videoTitle || guide.title}
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                allowFullScreen
              />
            </div>
          </div>
        ) : guide.image ? (
          <div className="card mt-7 overflow-hidden p-2.5">
            <ZoomableImage
              src={guide.image}
              alt={guide.title}
              caption={guide.title}
              className="aspect-[16/9]"
            />
          </div>
        ) : null}

        <section className="mt-8 rounded-3xl bg-canvas-soft p-5 sm:p-8">
          <SetupNotes text={guide.setupNotes} />
        </section>

        <div className="mt-10 flex flex-wrap items-center justify-between gap-3 border-t border-ink/10 pt-6">
          <Link href={`/jogos/${game?.slug ?? gameSlug}`} className="btn btn-secondary btn-sm">
            <ArrowLeft className="h-4 w-4 shrink-0" aria-hidden="true" />
            Voltar para {game?.shortName ?? gameSlug}
          </Link>
          <CopyLinkButton label="Compartilhar guia" variant="tertiary" className="btn-sm" />
        </div>

        {otherGuides.length > 0 ? (
          <section className="mt-12">
            <h2 className="font-display text-2xl font-extrabold tracking-tight text-ink">
              Outros guias de {game?.shortName ?? gameSlug}
            </h2>
            <div className="mt-5 grid gap-4 md:grid-cols-2">
              {otherGuides.map((item) => (
                <GuideCard key={item.slug} guide={item} />
              ))}
            </div>
          </section>
        ) : null}
      </div>

      <div className="fixed inset-x-0 bottom-0 z-30 flex items-center gap-2 border-t border-ink/10 bg-canvas/95 px-4 py-2.5 backdrop-blur sm:hidden">
        {guide.videoId ? (
          <a
            href={youtubeWatch(guide.videoId)}
            target="_blank"
            rel="noreferrer"
            className="btn btn-primary btn-sm flex-1"
          >
            <YoutubeIcon className="h-4 w-4 shrink-0" />
            YouTube
          </a>
        ) : null}
        <CopyLinkButton variant="tertiary" className="btn-sm flex-1" />
      </div>
    </div>
  );
}
