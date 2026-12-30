import { home, KID } from "./support";

/** How many documents of each kind there are. */
export async function dbCounts() {
  const [kids, rounds, answers, seen] = await Promise.all(
    [home.kids, home.rounds, home.answers, home.seen(KID)].map(
      async (ref) => (await ref.get()).size
    )
  );
  return { kids, rounds, answers, seen };
}
