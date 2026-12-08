"use client";

import { useEffect, useMemo, useState } from "react";
import { ArrowDown, ArrowUp, Check, ChevronDown, Copy, Eye, PenLine, Plus, RotateCcw, Search, Trash2, X } from "lucide-react";
import CustomSelect from "./CustomSelect";
import SetupNotes from "./SetupNotes";
import { collections, siteFields, type Field, type CollectionKey } from "@/lib/adminSchema";
import { buildAtlasGeometry, renderAtlasSvg, type AtlasGeometry, type RawAtlasJson } from "@/lib/atlasThumb";
import { decodeAtlasTreePayload, extractAtlasPayloadFromUrl } from "@/lib/atlasTree";
import { gameShortLabel, getAscendancyOptionsForGame, getQuickTagsForGame } from "@/lib/classes";
import { extractYoutubeId, slugify, youtubeThumb } from "@/lib/format";

type Row = Record<string, unknown>;
type Tab = CollectionKey | "site";
type Deploy = { sha: string; startedAt: number; label: string; href: string | null };

// Deploy do Cloudflare Pages leva ~2 min; passado esse tempo avisamos que está demorando.
const DEPLOY_POLL_MS = 5000;
const DEPLOY_TIMEOUT_S = 360;

// Imagem enviada vira commit e só aparece no site depois do rebuild (~2 min). Até lá o editor
// mostra a cópia local, pra Malaka ver o que acabou de enviar.
const uploadPreviews = new Map<string, string>();
const previewSrc = (url: string) => uploadPreviews.get(url) ?? url;

async function uploadImage(file: File): Promise<string> {
  const dataUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error("Não consegui ler a imagem."));
    reader.readAsDataURL(file);
  });
  const response = await fetch("/api/admin/upload", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({
      fileName: file.name,
      contentType: file.type,
      base64: dataUrl.slice(dataUrl.indexOf(",") + 1),
    }),
  });
  const json = await response.json();
  if (!response.ok) throw new Error(json.error || "Falha no upload");
  uploadPreviews.set(json.url, dataUrl);
  return json.url as string;
}

let atlasGeometryPromise: Promise<AtlasGeometry> | null = null;
function loadAtlasGeometry(): Promise<AtlasGeometry> {
  atlasGeometryPromise ??= fetch("/atlas/atlas-tree-3.30.json")
    .then((response) => response.json() as Promise<RawAtlasJson>)
    .then(buildAtlasGeometry);
  atlasGeometryPromise.catch(() => {
    atlasGeometryPromise = null;
  });
  return atlasGeometryPromise;
}

const inputClass = "field";

function Label({ children }: { children: React.ReactNode }) {
  return <span className="mb-1.5 block text-xs font-semibold text-body">{children}</span>;
}

function Hint({ children }: { children: React.ReactNode }) {
  return <p className="mt-1 text-xs text-mute">{children}</p>;
}

function ImageField({ value, onChange }: { value: string; onChange: (value: string) => void }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  return (
    <div className="flex flex-wrap items-start gap-3">
      {value ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={previewSrc(value)} alt="" className="h-20 w-32 rounded-xl border border-ink/10 object-cover" />
      ) : (
        <div className="flex h-20 w-32 items-center justify-center rounded-xl border border-dashed border-ink/20 text-[11px] text-mute">
          sem foto
        </div>
      )}
      <div className="flex-1 space-y-2">
        <input
          value={value}
          onChange={(event) => onChange(event.target.value)}
          placeholder="/media/minha-foto.png"
          className={inputClass}
        />
        <div className="flex items-center gap-2">
          <label className="btn btn-secondary btn-sm cursor-pointer">
            {busy ? "enviando…" : "Enviar imagem"}
            <input
              type="file"
              accept="image/*"
              className="hidden"
              onChange={async (event) => {
                const file = event.target.files?.[0];
                if (!file) return;
                setBusy(true);
                setError("");
                try {
                  onChange(await uploadImage(file));
                } catch (uploadError) {
                  setError(uploadError instanceof Error ? uploadError.message : "Falha no upload");
                } finally {
                  setBusy(false);
                }
              }}
            />
          </label>
          {value ? (
            <button
              type="button"
              onClick={() => onChange("")}
              className="text-xs font-semibold text-body hover:text-ink hover:underline"
            >
              remover
            </button>
          ) : null}
        </div>
        {error ? <p className="text-xs text-danger">{error}</p> : null}
      </div>
    </div>
  );
}

function ImagesField({ value, onChange }: { value: string[]; onChange: (value: string[]) => void }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [urlDraft, setUrlDraft] = useState("");

  const addUrl = () => {
    const clean = urlDraft.trim();
    if (!clean) return;
    onChange([...value, clean]);
    setUrlDraft("");
  };

  return (
    <div className="space-y-3">
      {value.length > 0 ? (
        <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
          {value.map((src, index) => (
            <div key={`${src}-${index}`} className="group relative overflow-hidden rounded-xl border border-ink/15 bg-canvas">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={previewSrc(src)} alt="" className="aspect-video w-full object-cover" />
              <div className="flex items-center justify-between gap-1 border-t border-ink/10 px-2 py-1">
                <span className="text-[11px] font-medium text-mute">Print {index + 1}</span>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    disabled={index === 0}
                    onClick={() => {
                      const next = [...value];
                      [next[index - 1], next[index]] = [next[index], next[index - 1]];
                      onChange(next);
                    }}
                    className="p-0.5 text-mute hover:text-ink disabled:opacity-25"
                    aria-label="Mover print para trás"
                  >
                    <ArrowUp className="h-3 w-3 -rotate-90" />
                  </button>
                  <button
                    type="button"
                    disabled={index === value.length - 1}
                    onClick={() => {
                      const next = [...value];
                      [next[index + 1], next[index]] = [next[index], next[index + 1]];
                      onChange(next);
                    }}
                    className="p-0.5 text-mute hover:text-ink disabled:opacity-25"
                    aria-label="Mover print para frente"
                  >
                    <ArrowDown className="h-3 w-3 -rotate-90" />
                  </button>
                  <button
                    type="button"
                    onClick={() => onChange(value.filter((_, itemIndex) => itemIndex !== index))}
                    className="p-0.5 text-mute hover:text-danger"
                    aria-label="Remover print"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      ) : null}

      <div className="flex flex-wrap items-center gap-2">
        <label className="btn btn-secondary btn-sm cursor-pointer">
          {busy ? "enviando…" : "Enviar prints"}
          <input
            type="file"
            accept="image/*"
            multiple
            className="hidden"
            onChange={async (event) => {
              const files = Array.from(event.target.files ?? []);
              if (!files.length) return;
              setBusy(true);
              setError("");
              try {
                const uploaded: string[] = [];
                for (const file of files) {
                  uploaded.push(await uploadImage(file));
                }
                onChange([...value, ...uploaded]);
              } catch (uploadError) {
                setError(uploadError instanceof Error ? uploadError.message : "Falha no upload");
              } finally {
                setBusy(false);
                event.target.value = "";
              }
            }}
          />
        </label>
        <div className="flex min-w-[200px] flex-1 gap-2">
          <input
            value={urlDraft}
            onChange={(event) => setUrlDraft(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === "Enter") {
                event.preventDefault();
                addUrl();
              }
            }}
            placeholder="Ou cole o link da imagem e aperte Enter"
            className={inputClass}
          />
          <button type="button" onClick={addUrl} className="btn btn-secondary btn-sm">
            Adicionar
          </button>
        </div>
      </div>
      {error ? <p className="text-xs text-danger">{error}</p> : null}
    </div>
  );
}

function TagsField({
  value,
  game,
  onChange,
}: {
  value: string[];
  game?: string;
  onChange: (value: string[]) => void;
}) {
  const [draft, setDraft] = useState("");
  const quickTags = getQuickTagsForGame(game);

  const toggleTag = (tag: string) => {
    if (value.includes(tag)) {
      onChange(value.filter((item) => item !== tag));
    } else {
      onChange([...value, tag]);
    }
  };

  const addDraft = () => {
    const clean = draft.trim();
    if (!clean) return;
    if (!value.includes(clean)) onChange([...value, clean]);
    setDraft("");
  };

  const customTags = value.filter((tag) => !quickTags.includes(tag));

  return (
    <div className="space-y-2.5">
      <div className="flex flex-wrap gap-1.5">
        {quickTags.map((tag) => {
          const active = value.includes(tag);
          return (
            <button
              key={tag}
              type="button"
              onClick={() => toggleTag(tag)}
              className={`rounded-full px-3 py-1 text-xs font-semibold transition-colors ${
                active ? "bg-chrome text-primary" : "bg-canvas text-body hover:bg-primary-pale hover:text-ink"
              }`}
            >
              {tag}
            </button>
          );
        })}
        {customTags.map((tag) => (
          <button
            key={tag}
            type="button"
            onClick={() => toggleTag(tag)}
            className="inline-flex items-center gap-1 rounded-full bg-chrome px-3 py-1 text-xs font-semibold text-primary"
          >
            {tag}
            <X className="h-3 w-3" aria-hidden="true" />
          </button>
        ))}
      </div>

      <div className="flex gap-2">
        <input
          value={draft}
          onChange={(event) => setDraft(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === "Enter") {
              event.preventDefault();
              addDraft();
            }
          }}
          placeholder="Outra tag (Enter pra adicionar)…"
          className={inputClass}
        />
        <button type="button" onClick={addDraft} className="btn btn-secondary btn-sm shrink-0">
          Adicionar
        </button>
      </div>
    </div>
  );
}

function YoutubeField({
  value,
  placeholder,
  onChange,
}: {
  value: string;
  placeholder?: string;
  onChange: (value: string) => void;
}) {
  return (
    <div className="space-y-2">
      <input
        value={value}
        onChange={(event) => onChange(extractYoutubeId(event.target.value) || event.target.value.trim())}
        placeholder={placeholder}
        className={inputClass}
      />
      {value ? (
        <div className="flex items-center gap-3 rounded-xl bg-canvas p-2">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={youtubeThumb(value)}
            alt=""
            className="h-12 w-20 rounded-lg object-cover bg-canvas-soft"
          />
          <div className="min-w-0 text-xs">
            <p className="font-semibold text-ink">Thumb carregada</p>
            <p className="truncate text-mute">ID: {value}</p>
          </div>
        </div>
      ) : null}
    </div>
  );
}

type SpotlightRow = { label: string; url: string; description: string };

function normalizeSpotlight(row?: { label?: string; url?: string; description?: string }): SpotlightRow {
  return {
    label: row?.label ?? "",
    url: row?.url ?? "",
    description: row?.description ?? "",
  };
}

function SpotlightField({
  value,
  onChange,
}: {
  value: { label?: string; url?: string; description?: string }[];
  onChange: (value: SpotlightRow[]) => void;
}) {
  const rows = value.map(normalizeSpotlight);

  const updateItem = (index: number, patch: Partial<SpotlightRow>) => {
    const next = rows.map((item, i) => (i === index ? { ...item, ...patch } : item));
    onChange(next);
  };

  const removeItem = (index: number) => {
    onChange(rows.filter((_, i) => i !== index));
  };

  const addItem = () => {
    onChange([...rows, { label: "", url: "", description: "" }]);
  };

  return (
    <div className="space-y-2.5">
      {rows.map((item, index) => (
        <div key={index} className="space-y-2 rounded-xl border border-ink/10 bg-canvas p-3">
          <div className="flex items-start gap-2">
            <div className="grid flex-1 gap-2 sm:grid-cols-2">
              <input
                value={item.label}
                onChange={(event) => updateItem(index, { label: event.target.value })}
                placeholder="Título (ex: Patch notes 3.30)"
                className={inputClass}
              />
              <input
                value={item.url}
                onChange={(event) => updateItem(index, { url: event.target.value })}
                placeholder="Link (https://…)"
                className={inputClass}
              />
            </div>
            <button
              type="button"
              onClick={() => removeItem(index)}
              className="mt-2 p-1 text-mute transition-colors hover:text-danger"
              aria-label="Remover link"
              title="Remover"
            >
              <Trash2 className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
          <input
            value={item.description}
            onChange={(event) => updateItem(index, { description: event.target.value })}
            placeholder="Descrição curta (ex: Tudo que mudou na liga, direto do fórum)"
            className={inputClass}
          />
        </div>
      ))}

      <button type="button" onClick={addItem} className="btn btn-secondary btn-sm">
        <Plus className="h-3.5 w-3.5" aria-hidden="true" />
        Adicionar link rápido
      </button>
    </div>
  );
}

type AtlasCheckState =
  | { status: "empty" }
  | { status: "loading" }
  | { status: "valid"; count: number; hashes: string[] }
  | { status: "external" };

function AtlasPreview({ hashes }: { hashes: string[] }) {
  const [geometry, setGeometry] = useState<AtlasGeometry | null>(null);
  useEffect(() => {
    let active = true;
    loadAtlasGeometry()
      .then((geo) => active && setGeometry(geo))
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  const src = useMemo(
    () => (geometry ? `data:image/svg+xml;charset=utf-8,${encodeURIComponent(renderAtlasSvg(geometry, hashes))}` : ""),
    [geometry, hashes],
  );

  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={src || undefined} alt="" className="h-12 w-20 shrink-0 rounded-lg border border-ink/10 bg-[#141414] object-cover" />
  );
}

function useAtlasResolution(rawUrl: string): AtlasCheckState {
  const trimmed = rawUrl.trim();
  const target = useMemo(() => (trimmed ? extractAtlasPayloadFromUrl(trimmed) : null), [trimmed]);
  const syncDecoded = useMemo(
    () => (target?.kind === "payload" ? decodeAtlasTreePayload(target.payload) : null),
    [target],
  );

  const [asyncState, setAsyncState] = useState<{ url: string; hashes: string[] | null }>({
    url: "",
    hashes: null,
  });

  useEffect(() => {
    if (target?.kind !== "poeplanner-short") return;
    let active = true;
    const controller = new AbortController();
    const timer = setTimeout(async () => {
      try {
        const res = await fetch(`/api/admin/atlas-resolve?url=${encodeURIComponent(trimmed)}`, {
          signal: controller.signal,
        });
        const json = await res.json();
        if (!active) return;
        setAsyncState({
          url: trimmed,
          hashes: json.ok && Array.isArray(json.hashes) ? (json.hashes as string[]) : [],
        });
      } catch {
        if (!active) return;
        setAsyncState({ url: trimmed, hashes: [] });
      }
    }, 250);

    return () => {
      active = false;
      clearTimeout(timer);
      controller.abort();
    };
  }, [target, trimmed]);

  if (!trimmed) return { status: "empty" };
  if (syncDecoded) return { status: "valid", count: syncDecoded.hashes.length, hashes: syncDecoded.hashes };
  if (target?.kind === "poeplanner-short") {
    if (asyncState.url !== trimmed || asyncState.hashes === null) return { status: "loading" };
    return asyncState.hashes.length > 0
      ? { status: "valid", count: asyncState.hashes.length, hashes: asyncState.hashes }
      : { status: "external" };
  }
  return { status: "external" };
}

function AtlasField({
  value,
  atlasImage,
  game,
  placeholder,
  onChangeUrl,
  onChangeImage,
}: {
  value: string;
  atlasImage: string;
  game?: string;
  placeholder?: string;
  onChangeUrl: (value: string) => void;
  onChangeImage: (value: string) => void;
}) {
  const isPoe1 = !game || game === "poe1";
  const resolution = useAtlasResolution(isPoe1 ? value : "");
  const [showUpload, setShowUpload] = useState(false);
  const uploadVisible = showUpload || Boolean(atlasImage);

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-semibold text-body">Tree do Atlas</span>
        {resolution.status !== "valid" ? (
          <button
            type="button"
            onClick={() => setShowUpload((prev) => !prev)}
            className="text-xs font-semibold text-mute transition-colors hover:text-ink"
          >
            {uploadVisible && !atlasImage ? "Usar só link" : "ou enviar print"}
          </button>
        ) : null}
      </div>

      <input
        value={value}
        onChange={(event) => onChangeUrl(event.target.value)}
        placeholder={placeholder}
        className={inputClass}
      />

      {!isPoe1 && value.trim() ? (
        <p className="text-xs text-mute">
          Link salvo no botão &ldquo;Abrir Atlas&rdquo;. Se quiser mostrar a imagem da árvore na página, clique em &ldquo;ou enviar print&rdquo;.
        </p>
      ) : null}

      {resolution.status === "loading" ? (
        <p className="text-xs text-mute">Lendo link da Atlas Tree…</p>
      ) : null}

      {resolution.status === "valid" ? (
        <div className="flex items-center gap-3 rounded-xl border border-positive-deep/20 bg-primary-pale/55 p-2 text-xs text-positive-deep">
          <AtlasPreview hashes={resolution.hashes} />
          <div className="min-w-0">
            <p className="font-semibold">
              ✓ {resolution.count} pontos · Tree interativa e capa geradas automaticamente
            </p>
          </div>
        </div>
      ) : null}

      {resolution.status === "external" ? (
        <p className="text-xs text-mute">
          Link salvo no botão &ldquo;Abrir Atlas&rdquo;. Para gerar o board automático, cole o link completo (PoEDB / PoE Planner / Path of Exile).
        </p>
      ) : null}

      {uploadVisible ? (
        <div className="rounded-xl border border-ink/10 bg-canvas/70 p-3">
          <ImageField value={atlasImage} onChange={onChangeImage} />
        </div>
      ) : null}
    </div>
  );
}

function RichNotesField({
  value,
  placeholder,
  onChange,
}: {
  value: string;
  placeholder?: string;
  onChange: (value: string) => void;
}) {
  const [preview, setPreview] = useState(false);

  const appendBlock = (snippet: string) => {
    const trimmed = value.trimEnd();
    const next = trimmed ? `${trimmed}\n\n${snippet}` : snippet;
    onChange(next);
    setPreview(false);
  };

  return (
    <div className="space-y-2">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => appendBlock("## Nova seção")}
            className="rounded-lg border border-ink/15 bg-canvas px-2.5 py-1 text-[11px] font-semibold text-ink transition-colors hover:bg-primary-pale"
          >
            + Seção
          </button>
          <button
            type="button"
            onClick={() =>
              appendBlock("### Nova pergunta ou tópico\nPergunta: \nResposta: ")
            }
            className="rounded-lg border border-ink/15 bg-canvas px-2.5 py-1 text-[11px] font-semibold text-ink transition-colors hover:bg-primary-pale"
          >
            + Pergunta / Card
          </button>
          <button
            type="button"
            onClick={() => appendBlock("- Item 1\n- Item 2")}
            className="rounded-lg border border-ink/15 bg-canvas px-2.5 py-1 text-[11px] font-semibold text-ink transition-colors hover:bg-primary-pale"
          >
            + Lista
          </button>
          <button
            type="button"
            onClick={() => appendBlock("Importante: ")}
            className="rounded-lg border border-ink/15 bg-canvas px-2.5 py-1 text-[11px] font-semibold text-ink transition-colors hover:bg-primary-pale"
          >
            + Destaque
          </button>
        </div>

        <button
          type="button"
          onClick={() => setPreview((prev) => !prev)}
          className="inline-flex items-center gap-1.5 rounded-lg bg-chrome px-2.5 py-1 text-[11px] font-semibold text-primary transition-opacity hover:opacity-90"
        >
          {preview ? (
            <>
              <PenLine className="h-3 w-3" aria-hidden="true" />
              Editar texto
            </>
          ) : (
            <>
              <Eye className="h-3 w-3" aria-hidden="true" />
              Pré-visualizar
            </>
          )}
        </button>
      </div>

      {preview ? (
        <div className="max-h-[460px] overflow-y-auto rounded-2xl border border-ink/15 bg-canvas-soft p-4">
          {value.trim() ? (
            <SetupNotes text={value} />
          ) : (
            <p className="text-xs text-mute">Nenhum conteúdo escrito ainda.</p>
          )}
        </div>
      ) : (
        <textarea
          value={value}
          onChange={(event) => onChange(event.target.value)}
          placeholder={placeholder}
          rows={12}
          className={`${inputClass} min-h-[240px] resize-y font-mono text-xs leading-relaxed`}
        />
      )}
    </div>
  );
}

function FieldInput({
  field,
  value,
  row,
  onChange,
  onPatch,
}: {
  field: Field;
  value: unknown;
  row?: Row;
  onChange: (value: unknown) => void;
  onPatch?: (patch: Row) => void;
}) {
  if (field.type === "textarea") {
    if (field.key === "setupNotes") {
      return (
        <div>
          <Label>{field.label}</Label>
          <RichNotesField
            value={String(value ?? "")}
            placeholder={field.placeholder}
            onChange={onChange}
          />
          {field.hint ? <Hint>{field.hint}</Hint> : null}
        </div>
      );
    }

    return (
      <div>
        <Label>{field.label}</Label>
        <textarea
          value={String(value ?? "")}
          onChange={(event) => onChange(event.target.value)}
          placeholder={field.placeholder}
          rows={3}
          className={inputClass}
        />
        {field.hint ? <Hint>{field.hint}</Hint> : null}
      </div>
    );
  }

  if (field.type === "tags") {
    const tags = Array.isArray(value) ? value.map(String) : [];
    return (
      <div>
        <Label>{field.label}</Label>
        <TagsField value={tags} game={String(row?.game ?? "poe1")} onChange={onChange} />
        {field.hint ? <Hint>{field.hint}</Hint> : null}
      </div>
    );
  }

  if (field.type === "youtube") {
    return (
      <div>
        <Label>{field.label}</Label>
        <YoutubeField value={String(value ?? "")} placeholder={field.placeholder} onChange={onChange} />
        {field.hint ? <Hint>{field.hint}</Hint> : null}
      </div>
    );
  }

  if (field.type === "ascendancy") {
    const current = String(value ?? "");
    const game = String(row?.game ?? "poe1");
    const baseOptions = getAscendancyOptionsForGame(game);
    const hasCurrent = !current || baseOptions.some((option) => option.value === current);
    const options = [
      { value: "", label: "Sem classe definida" },
      ...(hasCurrent ? [] : [{ value: current, label: current }]),
      ...baseOptions,
    ];
    return (
      <div>
        <Label>{field.label}</Label>
        <CustomSelect value={current} options={options} onChange={onChange} placeholder="Sem classe definida" />
        {field.hint ? <Hint>{field.hint}</Hint> : null}
      </div>
    );
  }

  if (field.type === "bool") {
    const checked = Boolean(value);
    return (
      <div>
        {field.half ? (
          <span className="mb-1.5 hidden text-xs font-semibold text-transparent sm:block" aria-hidden="true">
            &nbsp;
          </span>
        ) : null}
        <label
          className={`flex cursor-pointer items-center gap-3 rounded-xl border px-4 py-2.5 transition-colors ${
            checked ? "border-ink bg-primary-pale/60" : "border-ink/20 bg-canvas hover:border-ink/40"
          }`}
        >
          <input
            type="checkbox"
            checked={checked}
            onChange={(event) => onChange(event.target.checked)}
            className="peer sr-only"
          />
          <span
            aria-hidden="true"
            className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-md border transition-colors peer-focus-visible:ring-2 peer-focus-visible:ring-primary ${
              checked ? "border-chrome bg-chrome text-primary" : "border-ink/30 bg-canvas text-transparent"
            }`}
          >
            <Check className="h-3.5 w-3.5 stroke-[2.5]" />
          </span>
          <span className="text-sm font-semibold text-ink">{field.label}</span>
        </label>
        {field.hint ? <Hint>{field.hint}</Hint> : null}
      </div>
    );
  }

  if (field.type === "pills") {
    const selected = String(value ?? "");
    const baseOptions = field.options ?? [];
    const options = selected && !baseOptions.includes(selected) ? [selected, ...baseOptions] : baseOptions;
    return (
      <div>
        <Label>{field.label}</Label>
        <div className="flex flex-wrap gap-1.5">
          {options.map((option) => {
            const active = selected === option;
            return (
              <button
                key={option}
                type="button"
                onClick={() => onChange(active ? "" : option)}
                className={`rounded-full px-3 py-1 text-xs font-semibold transition-colors ${
                  active ? "bg-chrome text-primary" : "bg-canvas text-body hover:bg-primary-pale hover:text-ink"
                }`}
              >
                {field.optionLabels?.[option] ?? option}
              </button>
            );
          })}
        </div>
        {field.hint ? <Hint>{field.hint}</Hint> : null}
      </div>
    );
  }

  if (field.type === "select") {
    const options = (field.options ?? []).map((option) => ({
      value: option,
      label: field.optionLabels?.[option] ?? option,
    }));
    return (
      <div>
        <Label>{field.label}</Label>
        <CustomSelect value={String(value ?? "")} options={options} onChange={onChange} />
        {field.hint ? <Hint>{field.hint}</Hint> : null}
      </div>
    );
  }

  if (field.type === "image") {
    return (
      <div>
        <Label>{field.label}</Label>
        <ImageField value={String(value ?? "")} onChange={onChange} />
        {field.hint ? <Hint>{field.hint}</Hint> : null}
      </div>
    );
  }

  if (field.type === "images") {
    const items = Array.isArray(value) ? (value as string[]) : [];
    return (
      <div>
        <Label>{field.label}</Label>
        <ImagesField value={items} onChange={onChange} />
        {field.hint ? <Hint>{field.hint}</Hint> : null}
      </div>
    );
  }

  if (field.type === "spotlight") {
    const rows = Array.isArray(value) ? (value as { label?: string; url?: string; description?: string }[]) : [];
    return (
      <div>
        <Label>{field.label}</Label>
        <SpotlightField value={rows} onChange={onChange} />
        {field.hint ? <Hint>{field.hint}</Hint> : null}
      </div>
    );
  }

  if (field.key === "atlasUrl") {
    return (
      <div>
        <AtlasField
          value={String(value ?? "")}
          atlasImage={String(row?.atlasImage ?? "")}
          game={String(row?.game ?? "poe1")}
          placeholder={field.placeholder}
          onChangeUrl={(nextUrl) => onChange(nextUrl)}
          onChangeImage={(nextImage) => onPatch?.({ atlasImage: nextImage })}
        />
        {field.hint ? <Hint>{field.hint}</Hint> : null}
      </div>
    );
  }

  return (
    <div>
      <Label>{field.label}</Label>
      <input
        value={String(value ?? "")}
        onChange={(event) => onChange(event.target.value)}
        placeholder={field.placeholder}
        className={inputClass}
      />
      {field.hint ? <Hint>{field.hint}</Hint> : null}
    </div>
  );
}

export default function AdminEditor({
  initial,
}: {
  initial: { games: Row[]; builds: Row[]; guias: Row[]; links: Row[]; site: Row };
}) {
  const [tab, setTab] = useState<Tab>("builds");
  const [savedSnapshot, setSavedSnapshot] = useState(initial);
  const [data, setData] = useState(initial);
  const [editing, setEditing] = useState<number | null>(null);
  const [filter, setFilter] = useState("");
  const [gameFilter, setGameFilter] = useState("todos");
  const [dirty, setDirty] = useState(false);
  const [status, setStatus] = useState("");
  const [busy, setBusy] = useState(false);
  const [deploy, setDeploy] = useState<Deploy | null>(null);
  const [deployState, setDeployState] = useState<"waiting" | "live" | "slow">("waiting");
  const [elapsed, setElapsed] = useState(0);

  useEffect(() => {
    if (!deploy) return;
    let cancelled = false;
    setDeployState("waiting");
    setElapsed(0);

    const tick = async () => {
      const seconds = Math.floor((Date.now() - deploy.startedAt) / 1000);
      if (cancelled) return;
      setElapsed(seconds);
      try {
        const res = await fetch(`/version.json?t=${Date.now()}`, { cache: "no-store" });
        const live = (await res.json()) as { sha?: string };
        if (!cancelled && live.sha === deploy.sha) {
          setDeployState("live");
          window.clearInterval(timer);
          return;
        }
      } catch {
        // rede ou deploy em andamento: tenta de novo no próximo ciclo
      }
      if (!cancelled && seconds >= DEPLOY_TIMEOUT_S) setDeployState("slow");
    };

    const timer = window.setInterval(tick, DEPLOY_POLL_MS);
    const clock = window.setInterval(
      () => setElapsed(Math.floor((Date.now() - deploy.startedAt) / 1000)),
      1000,
    );
    void tick();
    return () => {
      cancelled = true;
      window.clearInterval(timer);
      window.clearInterval(clock);
    };
  }, [deploy]);

  const collection = collections.find((item) => item.key === tab);
  const rows = collection ? (data[collection.key] as Row[]) : [];
  const supportsGameFilter = tab === "builds" || tab === "guias";

  const visibleIndices = useMemo(() => {
    const term = filter.trim().toLowerCase();
    return rows
      .map((row, index) => ({ row, index }))
      .filter(({ row }) => {
        if (supportsGameFilter && gameFilter !== "todos" && String(row.game ?? "poe1") !== gameFilter) {
          return false;
        }
        if (!term) return true;
        return [row[collection?.titleKey ?? ""], row[collection?.subtitleKey ?? ""], row.game]
          .join(" ")
          .toLowerCase()
          .includes(term);
      });
  }, [rows, filter, gameFilter, supportsGameFilter, collection]);

  const titleOf = useMemo(
    () => (row: Row) => String(row[collection?.titleKey ?? ""] ?? "") || "(sem título)",
    [collection],
  );

  const ALL_TABS: Tab[] = ["builds", "guias", "games", "links", "site"];
  const tabLabels: Record<Tab, string> = {
    builds: "Builds",
    guias: "Guias & Farms",
    games: "Jogos",
    links: "Ferramentas",
    site: "Liga & Canal",
  };

  const dirtyTabs = useMemo(
    () =>
      ALL_TABS.filter((key) => JSON.stringify(data[key]) !== JSON.stringify(savedSnapshot[key])),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [data, savedSnapshot],
  );
  const hasUnsaved = dirty || dirtyTabs.length > 0;

  useEffect(() => {
    if (!hasUnsaved) return;
    const onBeforeUnload = (event: BeforeUnloadEvent) => {
      event.preventDefault();
    };
    window.addEventListener("beforeunload", onBeforeUnload);
    return () => window.removeEventListener("beforeunload", onBeforeUnload);
  }, [hasUnsaved]);

  async function save() {
    setBusy(true);
    setStatus("");
    try {
      const targets = dirtyTabs.length > 0 ? dirtyTabs : [tab];
      const body =
        targets.length === 1
          ? { collection: targets[0], data: data[targets[0]] }
          : { batch: targets.map((key) => ({ collection: key, data: data[key] })) };
      const response = await fetch("/api/admin/save", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(body),
      });
      const json = await response.json();
      if (!response.ok) throw new Error(json.error || "Falha ao salvar");
      setSavedSnapshot(data);
      setDirty(false);
      const countLabel =
        targets.length > 1
          ? `${targets.map((k) => tabLabels[k]).join(", ")} empacotados em 1 único deploy`
          : "Salvo";

      // Link público do item que estava aberto no editor (só builds e guias têm página própria).
      let href: string | null = null;
      if (targets.length === 1 && editing !== null && (tab === "builds" || tab === "guias")) {
        const row = (data[tab] as Row[])[editing];
        const slug = String(row?.slug ?? "");
        if (slug) href = `/jogos/${String(row.game ?? "poe1")}/${tab}/${slug}`;
      }
      setStatus("");
      if (typeof json.commit === "string") {
        setDeploy({ sha: json.commit, startedAt: Date.now(), label: countLabel, href });
      } else {
        setDeploy(null);
        setStatus(`${countLabel}! O site público atualiza em cerca de 2 minutos.`);
      }
    } catch (error) {
      setStatus(error instanceof Error ? error.message : "Falha ao salvar");
    } finally {
      setBusy(false);
    }
  }

  function updateRow(index: number, patch: Row) {
    if (!collection) return;
    const list = [...(data[collection.key] as Row[])];
    const current = list[index];
    const next = { ...current, ...patch };
    const currentSlug = String(current.slug ?? "");
    const savedRows = (savedSnapshot[collection.key] as Row[]) ?? [];
    const isSavedSlug = Boolean(
      currentSlug && savedRows.some((r) => String(r.slug ?? "") === currentSlug),
    );

    if (typeof patch.name === "string") {
      const prevAuto = slugify(String(current.name ?? ""));
      if (!currentSlug || (!isSavedSlug && currentSlug === prevAuto)) {
        next.slug = slugify(patch.name);
      }
    }
    if (typeof patch.title === "string") {
      const prevAuto = slugify(String(current.title ?? ""));
      if (!currentSlug || (!isSavedSlug && currentSlug === prevAuto)) {
        next.slug = slugify(patch.title);
      }
    }

    list[index] = next;
    setData({ ...data, [collection.key]: list });
    setDirty(true);
  }

  function discard() {
    setData(savedSnapshot);
    setDirty(false);
    setStatus("");
    if (collection && editing !== null && editing >= (savedSnapshot[collection.key] as Row[]).length) {
      setEditing(null);
    }
  }

  function updateSite(key: string, value: unknown) {
    setData({ ...data, site: { ...data.site, [key]: value } });
    setDirty(true);
  }

  function move(index: number, direction: -1 | 1) {
    if (!collection) return;
    const list = [...(data[collection.key] as Row[])];
    const target = index + direction;
    if (target < 0 || target >= list.length) return;
    [list[index], list[target]] = [list[target], list[index]];
    setData({ ...data, [collection.key]: list });
    setEditing(target);
    setDirty(true);
  }

  function duplicate(index: number) {
    if (!collection) return;
    const list = [...(data[collection.key] as Row[])];
    const source = list[index];
    const titleKey = collection.titleKey;
    const copy: Row = {
      ...source,
      [titleKey]: `${String(source[titleKey] ?? "")} (cópia)`.trim(),
      slug: source.slug ? `${String(source.slug)}-copia` : "",
    };
    list.splice(index + 1, 0, copy);
    setData({ ...data, [collection.key]: list });
    setEditing(index + 1);
    setDirty(true);
  }

  function remove(index: number) {
    if (!collection) return;
    if (!window.confirm("Apagar esse item? Depois clique em Salvar.")) return;
    const list = (data[collection.key] as Row[]).filter((_, position) => position !== index);
    setData({ ...data, [collection.key]: list });
    setEditing(null);
    setDirty(true);
  }

  const tabClass = (active: boolean) =>
    `rounded-full px-4 py-2 text-xs font-semibold transition-colors ${
      active ? "bg-chrome text-on-chrome" : "bg-canvas-soft text-body hover:bg-primary-pale hover:text-ink"
    }`;

  const editingRow = editing !== null ? rows[editing] : undefined;
  const visibleFilter = (f: Field) =>
    !f.onlyWhenKind || String(editingRow?.kind ?? "guia") === f.onlyWhenKind;
  const primaryFields = collection ? collection.fields.filter((f) => !f.advanced && visibleFilter(f)) : [];
  const advancedFields = collection ? collection.fields.filter((f) => f.advanced && visibleFilter(f)) : [];

  const siteGroups = useMemo(() => {
    const groups: { title: string; fields: Field[] }[] = [];
    for (const field of siteFields) {
      const groupName = field.group || "Geral";
      const existing = groups.find((g) => g.title === groupName);
      if (existing) existing.fields.push(field);
      else groups.push({ title: groupName, fields: [field] });
    }
    return groups;
  }, []);

  const gameOptionLabels = useMemo(() => {
    const map: Record<string, string> = {};
    for (const game of data.games) {
      const slug = String(game.slug ?? "").trim();
      const label = String(game.shortName ?? game.name ?? "").trim();
      if (slug && label) map[slug] = label;
    }
    return map;
  }, [data.games]);

  const resolveField = (field: Field, row: Row): Field => {
    if (field.key === "game" && field.type === "select") {
      return {
        ...field,
        options: Array.from(
          new Set([
            ...data.games.map((g) => String(g.slug ?? "").trim()).filter(Boolean),
            ...(field.options ?? []),
          ]),
        ),
        optionLabels: { ...gameOptionLabels, ...field.optionLabels },
      };
    }

    if (collection?.key === "guias" && field.key === "metric") {
      const isFarm = String(row.kind ?? "guia") === "farm";
      return {
        ...field,
        label: isFarm ? "Lucro / destaque no card (opcional)" : "Tema no card (opcional)",
        placeholder: isFarm ? "Ex: 20 div/h ou +1 div/mapa" : "Ex: Leveling ou Atlas",
      };
    }

    return field;
  };

  const formatSubtitle = (row: Row) => {
    const raw = String(row[collection?.subtitleKey ?? ""] ?? "");
    const labels: Record<string, string> = {
      ativo: "Ativo",
      "em-breve": "Em breve",
      guia: "Guia",
      farm: "Farm",
    };
    return labels[raw] ?? raw;
  };

  return (
    <div className="pb-20">
      <div className="mb-4 rounded-2xl border border-ink/10 bg-canvas-soft px-4 py-3 text-xs leading-relaxed text-body">
        <strong className="font-semibold text-ink">Dica de publicação:</strong> você pode editar várias abas (Builds, Guias, Jogos, Ferramentas) e enviar todas as imagens antes — ao clicar em{" "}
        <strong className="font-semibold text-ink">Publicar alterações</strong>, tudo é empacotado em{" "}
        <strong className="font-semibold text-ink">1 único deploy</strong> (economizando o limite mensal do Cloudflare Pages).
      </div>

      <div className="flex flex-wrap gap-2">
        {collections.map((item) => {
          const tabDirty = dirtyTabs.includes(item.key);
          return (
            <button
              key={item.key}
              type="button"
              onClick={() => {
                setTab(item.key);
                setEditing(null);
                setFilter("");
                setGameFilter("todos");
                setStatus("");
              }}
              className={`${tabClass(tab === item.key)} inline-flex items-center gap-1.5`}
            >
              {tabDirty ? <span className="h-2 w-2 rounded-full bg-warning" aria-label="alterado" /> : null}
              {item.label} ({data[item.key].length})
            </button>
          );
        })}
        <button
          type="button"
          onClick={() => {
            setTab("site");
            setEditing(null);
            setFilter("");
            setStatus("");
          }}
          className={`${tabClass(tab === "site")} inline-flex items-center gap-1.5`}
        >
          {dirtyTabs.includes("site") ? <span className="h-2 w-2 rounded-full bg-warning" aria-label="alterado" /> : null}
          Liga & Canal
        </button>
      </div>

      {status ? (
        <p className="mt-4 text-xs font-semibold text-positive-deep">{status}</p>
      ) : null}

      {deploy ? (
        <p className="mt-4 text-xs font-semibold text-positive-deep" role="status" aria-live="polite">
          {deployState === "live" ? (
            <>
              {deploy.label} · No ar ✓
              {deploy.href ? (
                <>
                  {" "}
                  <a href={deploy.href} target="_blank" rel="noreferrer" className="underline">
                    Abrir página
                  </a>
                </>
              ) : null}
            </>
          ) : deployState === "slow" ? (
            <>
              {deploy.label} · Está demorando mais que o normal. O conteúdo está salvo e o deploy continua no Cloudflare.
            </>
          ) : (
            <>
              {deploy.label} · Publicando… {Math.floor(elapsed / 60)}:{String(elapsed % 60).padStart(2, "0")}
            </>
          )}
        </p>
      ) : null}

      {tab === "site" ? (
        <div className="mt-5 space-y-5">
          {siteGroups.map((group) => (
            <div key={group.title} className="card-soft p-5">
              <h2 className="mb-4 font-display text-base font-extrabold tracking-tight text-ink">
                {group.title}
              </h2>
              <div className="grid gap-4 sm:grid-cols-2">
                {group.fields.map((field) => (
                  <div key={field.key} className={field.half ? "" : "sm:col-span-2"}>
                    <FieldInput
                      field={field}
                      value={data.site[field.key]}
                      onChange={(value) => updateSite(field.key, value)}
                    />
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="mt-5 grid gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.25fr)]">
          <div className="card-soft p-4">
            <div className="mb-3 flex flex-col gap-2">
              <button
                type="button"
                onClick={() => {
                  if (!collection) return;
                  const created = collection.create();
                  if (supportsGameFilter && gameFilter !== "todos") {
                    created.game = gameFilter;
                  }
                  const list = [created, ...(data[collection.key] as Row[])];
                  setData({ ...data, [collection.key]: list });
                  setEditing(0);
                  setFilter("");
                  setDirty(true);
                }}
                className="flex w-full items-center justify-center gap-1.5 rounded-xl border border-ink/15 bg-canvas px-3 py-2.5 text-xs font-semibold text-ink transition-colors hover:bg-primary-pale"
              >
                <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                Adicionar {collection?.label.toLowerCase()}
                {supportsGameFilter && gameFilter !== "todos"
                  ? ` (${gameOptionLabels[gameFilter] ?? gameShortLabel(gameFilter)})`
                  : ""}
              </button>

              {supportsGameFilter ? (
                <div className="flex flex-wrap gap-1.5">
                  <button
                    type="button"
                    onClick={() => {
                      setGameFilter("todos");
                      setEditing(null);
                    }}
                    className={`rounded-full px-2.5 py-1 text-[11px] font-semibold transition-colors ${
                      gameFilter === "todos"
                        ? "bg-chrome text-primary"
                        : "bg-canvas text-body hover:bg-primary-pale hover:text-ink"
                    }`}
                  >
                    Todos ({rows.length})
                  </button>
                  {data.games.map((g) => {
                    const slug = String(g.slug ?? "").trim();
                    if (!slug) return null;
                    const count = rows.filter((r) => String(r.game ?? "poe1") === slug).length;
                    const active = gameFilter === slug;
                    return (
                      <button
                        key={slug}
                        type="button"
                        onClick={() => {
                          setGameFilter(slug);
                          setEditing(null);
                        }}
                        className={`rounded-full px-2.5 py-1 text-[11px] font-semibold transition-colors ${
                          active
                            ? "bg-chrome text-primary"
                            : "bg-canvas text-body hover:bg-primary-pale hover:text-ink"
                        }`}
                      >
                        {String(g.shortName ?? g.name ?? slug)} ({count})
                      </button>
                    );
                  })}
                </div>
              ) : null}

              {rows.length > 5 ? (
                <div className="relative">
                  <Search
                    className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-mute"
                    aria-hidden="true"
                  />
                  <input
                    value={filter}
                    onChange={(event) => setFilter(event.target.value)}
                    placeholder="Buscar na lista…"
                    className="w-full rounded-xl border border-ink/15 bg-canvas py-2 pl-8 pr-3 text-xs text-ink outline-none focus:border-ink"
                  />
                </div>
              ) : null}
            </div>

            <ul className="space-y-1.5">
              {visibleIndices.map(({ row, index }) => (
                <li
                  key={`${String(row.slug ?? row.name ?? index)}-${index}`}
                  className={`flex items-center gap-1.5 rounded-xl border px-3 py-2 transition-colors ${
                    editing === index
                      ? "border-ink/40 bg-primary-pale"
                      : "border-transparent bg-canvas hover:border-ink/20"
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => setEditing(index)}
                    className="flex-1 truncate text-left text-sm font-medium text-ink"
                  >
                    {supportsGameFilter && gameFilter === "todos" && row.game ? (
                      <span className="mr-1.5 rounded bg-canvas-soft px-1.5 py-0.5 text-[10px] font-bold uppercase text-mute">
                        {gameOptionLabels[String(row.game)] ?? gameShortLabel(String(row.game))}
                      </span>
                    ) : null}
                    {titleOf(row)}
                    <span className="ml-2 text-[11px] text-mute">{formatSubtitle(row)}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => duplicate(index)}
                    className="p-1 text-mute hover:text-ink"
                    aria-label="duplicar"
                    title="Duplicar"
                  >
                    <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    onClick={() => move(index, -1)}
                    className="p-1 text-mute hover:text-ink"
                    aria-label="subir"
                    title="Subir"
                  >
                    <ArrowUp className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    onClick={() => move(index, 1)}
                    className="p-1 text-mute hover:text-ink"
                    aria-label="descer"
                    title="Descer"
                  >
                    <ArrowDown className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    onClick={() => remove(index)}
                    className="p-1 text-mute hover:text-danger"
                    aria-label="apagar"
                    title="Apagar"
                  >
                    <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                </li>
              ))}
            </ul>
          </div>

          <div className="card-soft p-5">
            {collection && editing !== null && rows[editing] ? (
              <div className="grid gap-4 sm:grid-cols-2">
                {primaryFields.map((field) => {
                  const resolved = resolveField(field, rows[editing]);
                  return (
                    <div key={`${editing}-${field.key}`} className={resolved.half ? "" : "sm:col-span-2"}>
                      <FieldInput
                        field={resolved}
                        value={rows[editing][field.key]}
                        row={rows[editing]}
                        onChange={(value) => updateRow(editing, { [field.key]: value })}
                        onPatch={(patch) => updateRow(editing, patch)}
                      />
                    </div>
                  );
                })}

                {advancedFields.length > 0 ? (
                  <details className="rounded-2xl border border-ink/10 bg-canvas/60 p-4 sm:col-span-2">
                    <summary className="flex cursor-pointer list-none items-center justify-between text-xs font-semibold text-body">
                      <span>Mais opções (opcional)</span>
                      <ChevronDown className="h-4 w-4 text-mute" aria-hidden="true" />
                    </summary>
                    <div className="mt-4 grid gap-4 sm:grid-cols-2">
                      {advancedFields.map((field) => {
                        const resolved = resolveField(field, rows[editing]);
                        return (
                          <div key={`${editing}-${field.key}`} className={resolved.half ? "" : "sm:col-span-2"}>
                            <FieldInput
                              field={resolved}
                              value={rows[editing][field.key]}
                              row={rows[editing]}
                              onChange={(value) => updateRow(editing, { [field.key]: value })}
                              onPatch={(patch) => updateRow(editing, patch)}
                            />
                          </div>
                        );
                      })}
                    </div>
                  </details>
                ) : null}
              </div>
            ) : (
              <p className="text-sm text-body">
                Escolha um item na lista (ou adicione um novo) pra editar.
              </p>
            )}
          </div>
        </div>
      )}

      {hasUnsaved ? (
        <div
          role="dialog"
          aria-label="Alterações não publicadas"
          className="fixed bottom-6 left-1/2 z-50 flex w-max max-w-[calc(100%-2rem)] -translate-x-1/2 items-center justify-between gap-4 rounded-2xl border border-on-chrome/15 bg-chrome px-5 py-3.5 text-on-chrome shadow-[0_24px_60px_-12px_rgba(14,15,12,0.55)]"
        >
          <span className="flex items-center gap-2.5 text-sm font-semibold text-on-chrome">
            <span className="h-2.5 w-2.5 shrink-0 rounded-full bg-warning" />
            <span className="hidden sm:inline">
              {dirtyTabs.length > 1
                ? `${dirtyTabs.map((k) => tabLabels[k]).join(" + ")} · 1 único deploy`
                : "Alterações prontas · 1 deploy"}
            </span>
            <span className="sm:hidden">
              {dirtyTabs.length > 1 ? `${dirtyTabs.length} abas · 1 deploy` : "Não publicado"}
            </span>
          </span>
          <div className="flex shrink-0 items-center gap-2">
            <button
              type="button"
              onClick={discard}
              disabled={busy}
              className="inline-flex h-10 items-center gap-1.5 whitespace-nowrap rounded-3xl px-3.5 text-sm font-semibold text-on-chrome/80 transition-colors hover:bg-on-chrome/10 hover:text-on-chrome disabled:opacity-50"
            >
              <RotateCcw className="h-4 w-4" aria-hidden="true" />
              Desfazer
            </button>
            <button
              type="button"
              onClick={save}
              disabled={busy}
              className="btn btn-primary h-10 whitespace-nowrap px-5 text-sm disabled:opacity-50"
            >
              {busy ? "Publicando…" : "Publicar alterações"}
            </button>
          </div>
        </div>
      ) : null}
    </div>
  );
}
