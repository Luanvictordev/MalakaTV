"use client";

import { useEffect, useState } from "react";
import AdminEditor from "./AdminEditor";

type Row = Record<string, unknown>;
type Data = { games: Row[]; builds: Row[]; guias: Row[]; links: Row[]; site: Row };

export default function AdminApp() {
  const [data, setData] = useState<Data | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    fetch("/api/admin/data")
      .then(async (response) => {
        if (response.status === 401) {
          window.location.replace("/login?next=/admin");
          return;
        }
        const json = await response.json();
        if (!response.ok) throw new Error(json.error || "Falha ao carregar o painel.");
        if (active) setData(json as Data);
      })
      .catch((loadError) => {
        if (active) setError(loadError instanceof Error ? loadError.message : "Falha ao carregar o painel.");
      });
    return () => {
      active = false;
    };
  }, []);

  async function signOut() {
    try {
      await fetch("/api/logout", { method: "POST" });
    } finally {
      window.location.assign("/");
    }
  }

  return (
    <div className="bg-canvas">
      <div className="mx-auto max-w-[1200px] px-5 py-10">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="font-display text-[clamp(1.75rem,3.5vw,2.5rem)] font-extrabold leading-tight tracking-[-0.03em] text-ink">
              Painel do Malaka
            </h1>
            <p className="mt-1 text-sm text-body">
              Gerencie builds, farms, guias, jogos, ferramentas e textos da home em um só lugar.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <span className="badge badge-neutral">Malaka</span>
            <button type="button" onClick={signOut} className="btn btn-tertiary btn-sm">
              Sair
            </button>
          </div>
        </div>

        <div className="mt-6">
          {data ? (
            <AdminEditor initial={data} />
          ) : error ? (
            <p className="rounded-xl bg-danger-bg px-3 py-2 text-sm font-medium text-danger">{error}</p>
          ) : (
            <p className="text-sm text-mute">Carregando o conteúdo mais recente…</p>
          )}
        </div>
      </div>
    </div>
  );
}
