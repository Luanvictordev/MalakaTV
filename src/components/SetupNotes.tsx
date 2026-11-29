import { Fragment } from "react";
import { AlertTriangle, Lightbulb } from "lucide-react";
import { cleanExternalUrl, hostOf } from "@/lib/format";

const INLINE_URL_RE = /(https?:\/\/[^\s"'<>]+)/gi;
const BOLD_RE = /(\*\*[^*]+\*\*)/g;
const SPEAKER_RE = /^(Pergunta|Resposta|Jonathan(?:\s+Rogers)?)\s*:\s*(.+)$/i;

function renderUrls(text: string, keyPrefix: string) {
  const parts = text.split(INLINE_URL_RE);
  if (parts.length === 1) return text;

  return parts.map((part, idx) => {
    if (idx % 2 === 1) {
      const trailingMatch = part.match(/[),.;]+$/);
      const trailing = trailingMatch ? trailingMatch[0] : "";
      const rawUrl = trailing ? part.slice(0, -trailing.length) : part;
      const clean = cleanExternalUrl(rawUrl);
      if (clean) {
        const label = hostOf(clean) || clean;
        return (
          <Fragment key={`${keyPrefix}-${idx}`}>
            <a
              href={clean}
              target="_blank"
              rel="noreferrer"
              title={clean}
              className="font-semibold text-ink underline decoration-ink/35 underline-offset-2 transition-colors hover:decoration-ink"
            >
              {label} ↗
            </a>
            {trailing}
          </Fragment>
        );
      }
    }
    return <Fragment key={`${keyPrefix}-${idx}`}>{part}</Fragment>;
  });
}

function renderInlineText(text: string) {
  const segments = text.split(BOLD_RE);
  if (segments.length === 1) return renderUrls(text, "u");

  return segments.map((seg, idx) => {
    if (seg.startsWith("**") && seg.endsWith("**") && seg.length > 4) {
      return (
        <strong key={`b-${idx}`} className="font-semibold text-ink">
          {renderUrls(seg.slice(2, -2), `b-${idx}`)}
        </strong>
      );
    }
    return <Fragment key={`t-${idx}`}>{renderUrls(seg, `t-${idx}`)}</Fragment>;
  });
}

type Block =
  | { type: "section"; text: string }
  | { type: "card"; title: string; body: Block[] }
  | { type: "heading"; text: string }
  | { type: "callout"; variant: "tip" | "warn"; label: string; text: string }
  | { type: "speaker"; label: string; isQuestion: boolean; text: string }
  | { type: "ul"; items: string[] }
  | { type: "ol"; items: string[] }
  | { type: "p"; text: string };

const TIP_RE = /^(dica|tip)\s*:\s*(.+)$/i;
const WARN_RE = /^(aten[çc][ãa]o|aviso|importante|cuidado)\s*:\s*(.+)$/i;
const H2_RE = /^##\s+(.+)$/;
const H3_RE = /^###\s+(.+)$/;
const H1_RE = /^#\s+(.+)$/;
const UL_RE = /^[-*•]\s+(.+)$/;
const OL_RE = /^\d+[.)]\s+(.+)$/;

function isColonHeading(line: string): boolean {
  if (!line.endsWith(":") || line.length > 64) return false;
  if (/^https?:/i.test(line)) return false;
  if (TIP_RE.test(`${line} x`) || WARN_RE.test(`${line} x`)) return false;
  return true;
}

function parseInnerBlocks(lines: string[]): Block[] {
  const blocks: Block[] = [];
  let ulBuffer: string[] = [];
  let olBuffer: string[] = [];
  let pBuffer: string[] = [];

  const flushLists = () => {
    if (ulBuffer.length > 0) {
      blocks.push({ type: "ul", items: ulBuffer });
      ulBuffer = [];
    }
    if (olBuffer.length > 0) {
      blocks.push({ type: "ol", items: olBuffer });
      olBuffer = [];
    }
  };

  const flushParagraph = () => {
    if (pBuffer.length > 0) {
      blocks.push({ type: "p", text: pBuffer.join("\n") });
      pBuffer = [];
    }
  };

  for (const rawLine of lines) {
    const line = rawLine.trim();

    if (!line) {
      flushLists();
      flushParagraph();
      continue;
    }

    const tipMatch = line.match(TIP_RE);
    if (tipMatch) {
      flushLists();
      flushParagraph();
      blocks.push({ type: "callout", variant: "tip", label: tipMatch[1], text: tipMatch[2] });
      continue;
    }

    const warnMatch = line.match(WARN_RE);
    if (warnMatch) {
      flushLists();
      flushParagraph();
      blocks.push({ type: "callout", variant: "warn", label: warnMatch[1], text: warnMatch[2] });
      continue;
    }

    const speakerMatch = line.match(SPEAKER_RE);
    if (speakerMatch) {
      flushLists();
      flushParagraph();
      const label = speakerMatch[1];
      blocks.push({
        type: "speaker",
        label,
        isQuestion: /^pergunta$/i.test(label),
        text: speakerMatch[2],
      });
      continue;
    }

    const h1Match = line.match(H1_RE);
    if (h1Match) {
      flushLists();
      flushParagraph();
      blocks.push({ type: "heading", text: h1Match[1].trim() });
      continue;
    }

    if (isColonHeading(line)) {
      flushLists();
      flushParagraph();
      blocks.push({ type: "heading", text: line.slice(0, -1).trim() });
      continue;
    }

    const ulMatch = line.match(UL_RE);
    if (ulMatch) {
      flushParagraph();
      if (olBuffer.length > 0) {
        blocks.push({ type: "ol", items: olBuffer });
        olBuffer = [];
      }
      ulBuffer.push(ulMatch[1]);
      continue;
    }

    const olMatch = line.match(OL_RE);
    if (olMatch) {
      flushParagraph();
      if (ulBuffer.length > 0) {
        blocks.push({ type: "ul", items: ulBuffer });
        ulBuffer = [];
      }
      olBuffer.push(olMatch[1]);
      continue;
    }

    flushLists();
    pBuffer.push(line);
  }

  flushLists();
  flushParagraph();
  return blocks;
}

function parseSetupNotes(raw: string): Block[] {
  const lines = raw.replace(/\r\n/g, "\n").split("\n");
  const hasCards = lines.some((l) => H3_RE.test(l.trim()));

  if (!hasCards) {
    // Modo clássico (farms / notas simples): ## vira heading normal
    return parseInnerBlocks(lines.map((l) => l.replace(/^##\s+/, "# ")));
  }

  // Modo estruturado (guias / Q&A): ## = título de seção, ### = card visual
  const topBlocks: Block[] = [];
  let looseLines: string[] = [];
  let currentCard: { title: string; lines: string[] } | null = null;

  const flushLoose = () => {
    if (looseLines.length > 0) {
      topBlocks.push(...parseInnerBlocks(looseLines));
      looseLines = [];
    }
  };

  const flushCard = () => {
    if (currentCard) {
      topBlocks.push({
        type: "card",
        title: currentCard.title,
        body: parseInnerBlocks(currentCard.lines),
      });
      currentCard = null;
    }
  };

  for (const rawLine of lines) {
    const trimmed = rawLine.trim();
    const h2 = trimmed.match(H2_RE);
    if (h2) {
      flushCard();
      flushLoose();
      topBlocks.push({ type: "section", text: h2[1].trim() });
      continue;
    }

    const h3 = trimmed.match(H3_RE);
    if (h3) {
      flushCard();
      flushLoose();
      currentCard = { title: h3[1].trim(), lines: [] };
      continue;
    }

    if (currentCard) {
      currentCard.lines.push(rawLine);
    } else {
      looseLines.push(rawLine);
    }
  }

  flushCard();
  flushLoose();
  return topBlocks;
}

function renderBlock(block: Block, index: number) {
  if (block.type === "section") {
    return (
      <div key={index} className="flex items-center gap-3 pt-6 first:pt-0">
        <h2 className="font-display text-xl font-extrabold tracking-tight text-ink sm:text-2xl">
          {block.text}
        </h2>
        <span className="rule flex-1" />
      </div>
    );
  }

  if (block.type === "card") {
    return (
      <article
        key={index}
        className="rounded-2xl border border-ink/10 bg-canvas p-5 shadow-[0_2px_10px_-6px_rgba(14,15,12,0.08)] sm:p-6"
      >
        <h3 className="font-display text-base font-extrabold leading-snug tracking-tight text-ink sm:text-lg">
          {block.title}
        </h3>
        {block.body.length > 0 ? (
          <div className="mt-3 space-y-3 text-[15px] leading-relaxed text-body">
            {block.body.map((child, childIdx) => renderBlock(child, childIdx))}
          </div>
        ) : null}
      </article>
    );
  }

  if (block.type === "heading") {
    return (
      <h3
        key={index}
        className="pt-2 font-display text-base font-extrabold tracking-tight text-ink first:pt-0"
      >
        {block.text}
      </h3>
    );
  }

  if (block.type === "speaker") {
    if (block.isQuestion) {
      return (
        <p
          key={index}
          className="rounded-xl bg-canvas-soft px-3.5 py-2.5 text-sm leading-relaxed text-body"
        >
          <span className="font-semibold text-mute">{block.label}: </span>
          <span className="italic">{renderInlineText(block.text)}</span>
        </p>
      );
    }
    return (
      <p key={index} className="leading-relaxed text-body">
        <span className="font-display font-bold text-ink">{block.label}: </span>
        {renderInlineText(block.text)}
      </p>
    );
  }

  if (block.type === "callout") {
    const isTip = block.variant === "tip";
    return (
      <div
        key={index}
        className={`flex items-start gap-3 rounded-2xl border p-4 ${
          isTip
            ? "border-primary/30 bg-primary-pale/50 text-ink"
            : "border-amber-500/30 bg-amber-500/10 text-ink"
        }`}
      >
        {isTip ? (
          <Lightbulb className="mt-0.5 h-4 w-4 shrink-0 text-ink" aria-hidden="true" />
        ) : (
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400" aria-hidden="true" />
        )}
        <p className="min-w-0 text-sm leading-relaxed">
          <span className="font-display font-bold capitalize">{block.label}: </span>
          <span className="text-body">{renderInlineText(block.text)}</span>
        </p>
      </div>
    );
  }

  if (block.type === "ul") {
    return (
      <ul key={index} className="space-y-2">
        {block.items.map((item, itemIdx) => (
          <li key={itemIdx} className="flex items-start gap-2.5">
            <span
              className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-primary"
              aria-hidden="true"
            />
            <span className="min-w-0">{renderInlineText(item)}</span>
          </li>
        ))}
      </ul>
    );
  }

  if (block.type === "ol") {
    return (
      <ol key={index} className="space-y-2.5">
        {block.items.map((item, itemIdx) => (
          <li
            key={itemIdx}
            className="flex items-start gap-3 rounded-xl border border-ink/8 bg-canvas px-3.5 py-2.5"
          >
            <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-chrome font-display text-[11px] font-extrabold text-primary">
              {itemIdx + 1}
            </span>
            <span className="min-w-0 text-ink">{renderInlineText(item)}</span>
          </li>
        ))}
      </ol>
    );
  }

  return (
    <p key={index} className="whitespace-pre-line">
      {renderInlineText(block.text)}
    </p>
  );
}

export default function SetupNotes({ text }: { text: string }) {
  const blocks = parseSetupNotes(text);

  return (
    <div className="space-y-4 break-words text-[15px] leading-relaxed text-body">
      {blocks.map((block, index) => renderBlock(block, index))}
    </div>
  );
}
