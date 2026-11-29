import type { Env } from "./pagesEnv";

// Lê e grava arquivos do repositório pela API de conteúdo do GitHub. Cada gravação vira um commit
// na branch publicada e o Cloudflare Pages refaz o site sozinho.
const API = "https://api.github.com";

function repoConfig(env: Env) {
  if (!env.GITHUB_TOKEN || !env.GITHUB_REPO) {
    throw new Error("Configure GITHUB_TOKEN e GITHUB_REPO no Cloudflare Pages pra salvar pelo painel.");
  }
  return { token: env.GITHUB_TOKEN, repo: env.GITHUB_REPO, branch: env.GITHUB_BRANCH || "main" };
}

function headers(token: string): HeadersInit {
  return {
    Authorization: `Bearer ${token}`,
    Accept: "application/vnd.github+json",
    "User-Agent": "malakatv-admin",
    "X-GitHub-Api-Version": "2022-11-28",
  };
}

function fileUrl(repo: string, path: string) {
  return `${API}/repos/${repo}/contents/${path.split("/").map(encodeURIComponent).join("/")}`;
}

function decodeBase64Utf8(base64: string): string {
  const binary = atob(base64.replace(/\s/g, ""));
  const bytes = Uint8Array.from(binary, (char) => char.charCodeAt(0));
  return new TextDecoder().decode(bytes);
}

function encodeBase64Utf8(text: string): string {
  const bytes = new TextEncoder().encode(text);
  let binary = "";
  for (let i = 0; i < bytes.length; i += 0x8000) {
    binary += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  }
  return btoa(binary);
}

export async function readRepoFile(env: Env, path: string): Promise<{ text: string; sha: string } | null> {
  const { token, repo, branch } = repoConfig(env);
  const res = await fetch(`${fileUrl(repo, path)}?ref=${encodeURIComponent(branch)}`, { headers: headers(token) });
  if (res.status === 404) return null;
  if (!res.ok) throw new Error(`GitHub respondeu ${res.status} ao ler ${path}.`);
  const data = (await res.json()) as { content: string; sha: string };
  return { text: decodeBase64Utf8(data.content), sha: data.sha };
}

async function putFile(env: Env, path: string, base64: string, message: string): Promise<void> {
  const { token, repo, branch } = repoConfig(env);
  const head = await fetch(`${fileUrl(repo, path)}?ref=${encodeURIComponent(branch)}`, { headers: headers(token) });
  if (!head.ok && head.status !== 404) throw new Error(`GitHub respondeu ${head.status} ao ler ${path}.`);
  const sha = head.ok ? ((await head.json()) as { sha: string }).sha : undefined;

  const res = await fetch(fileUrl(repo, path), {
    method: "PUT",
    headers: { ...headers(token), "content-type": "application/json" },
    body: JSON.stringify({ message, content: base64, branch, ...(sha ? { sha } : {}) }),
  });
  if (res.status === 409) throw new Error("O conteúdo mudou enquanto você editava. Recarregue o painel e tente de novo.");
  if (!res.ok) throw new Error(`GitHub respondeu ${res.status} ao salvar ${path}.`);
}

export function writeRepoText(env: Env, path: string, text: string, message: string) {
  return putFile(env, path, encodeBase64Utf8(text), message);
}

export function writeRepoBase64(env: Env, path: string, base64: string, message: string) {
  return putFile(env, path, base64, message);
}
