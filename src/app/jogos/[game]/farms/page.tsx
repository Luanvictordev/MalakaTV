import { redirect } from "next/navigation";
import { getGames } from "@/lib/content";

export async function generateStaticParams() {
  return (await getGames()).map((game) => ({ game: game.slug }));
}

export default async function GameFarmsRedirect({
  params,
}: {
  params: Promise<{ game: string }>;
}) {
  const { game } = await params;
  redirect(`/jogos/${game}#farms`);
}
