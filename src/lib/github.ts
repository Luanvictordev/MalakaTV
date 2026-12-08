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

async function putFile(env: Env, path: string, base64: string, message: string): Promise<string> {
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
  const data = (await res.json()) as { commit: { sha: string } };
  return data.commit.sha;
}

export function writeRepoText(env: Env, path: string, text: string, message: string) {
  return putFile(env, path, encodeBase64Utf8(text), message);
}

export function writeRepoBase64(env: Env, path: string, base64: string, message: string) {
  return putFile(env, path, base64, message);
}

/** Grava vários arquivos de texto em um único commit atômico (gera apenas 1 deploy no Cloudflare Pages). Devolve o SHA do commit. */
export async function writeRepoBatch(
  env: Env,
  files: { path: string; text: string }[],
  message: string,
): Promise<string> {
  if (files.length === 0) throw new Error("Nenhum arquivo para gravar.");
  if (files.length === 1) {
    return writeRepoText(env, files[0].path, files[0].text, message);
  }

  const { token, repo, branch } = repoConfig(env);
  const h = { ...headers(token), "content-type": "application/json" };

  // 1. Pega o commit atual da branch
  const refRes = await fetch(`${API}/repos/${repo}/git/ref/heads/${encodeURIComponent(branch)}`, { headers: h });
  if (!refRes.ok) throw new Error(`GitHub respondeu ${refRes.status} ao ler branch ${branch}.`);
  const refData = (await refRes.json()) as { object: { sha: string } };
  const headSha = refData.object.sha;

  // 2. Pega a tree base desse commit
  const commitRes = await fetch(`${API}/repos/${repo}/git/commits/${headSha}`, { headers: h });
  if (!commitRes.ok) throw new Error(`GitHub respondeu ${commitRes.status} ao ler commit atual.`);
  const commitData = (await commitRes.json()) as { tree: { sha: string } };
  const baseTreeSha = commitData.tree.sha;

  // 3. Cria uma nova tree com todos os arquivos alterados de uma vez
  const treeRes = await fetch(`${API}/repos/${repo}/git/trees`, {
    method: "POST",
    headers: h,
    body: JSON.stringify({
      base_tree: baseTreeSha,
      tree: files.map((file) => ({
        path: file.path,
        mode: "100644",
        type: "blob",
        content: file.text,
      })),
    }),
  });
  if (!treeRes.ok) throw new Error(`GitHub respondeu ${treeRes.status} ao montar pacote de arquivos.`);
  const treeData = (await treeRes.json()) as { sha: string };

  // 4. Cria 1 único commit apontando pra nova tree
  const newCommitRes = await fetch(`${API}/repos/${repo}/git/commits`, {
    method: "POST",
    headers: h,
    body: JSON.stringify({
      message,
      tree: treeData.sha,
      parents: [headSha],
    }),
  });
  if (!newCommitRes.ok) throw new Error(`GitHub respondeu ${newCommitRes.status} ao criar commit.`);
  const newCommitData = (await newCommitRes.json()) as { sha: string };

  // 5. Avança a branch para o novo commit
  const updateRes = await fetch(`${API}/repos/${repo}/git/refs/heads/${encodeURIComponent(branch)}`, {
    method: "PATCH",
    headers: h,
    body: JSON.stringify({ sha: newCommitData.sha, force: false }),
  });
  if (updateRes.status === 422 || updateRes.status === 409) {
    throw new Error("O conteúdo mudou enquanto você editava. Recarregue o painel e tente de novo.");
  }
  if (!updateRes.ok) throw new Error(`GitHub respondeu ${updateRes.status} ao publicar alterações.`);
  return newCommitData.sha;
}
