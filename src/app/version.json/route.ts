// Commit que está no ar. O painel compara com o commit que acabou de salvar pra saber quando o deploy terminou.
export const dynamic = "force-static";

export function GET() {
  return Response.json({ sha: process.env.CF_PAGES_COMMIT_SHA ?? "dev" });
}
