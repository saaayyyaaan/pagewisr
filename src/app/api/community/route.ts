import { NextResponse } from "next/server";
import {
  communityCount,
  listEntries,
  type CommunitySort,
} from "@/lib/db/community";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const SORTS: CommunitySort[] = ["top", "new", "improved", "recent"];

/**
 * The public ranking.
 *
 * No session: everything here was published by the account that owns the site,
 * and the whole point of listing is to be seen. The payload carries the full
 * category scores because the compare tool works off this same list — two
 * sites side by side should not cost two more round trips.
 */
export async function GET(request: Request) {
  const params = new URL(request.url).searchParams;

  const requested = params.get("sort") as CommunitySort | null;
  const sort: CommunitySort =
    requested && SORTS.includes(requested) ? requested : "top";

  const limit = Number(params.get("limit")) || 200;

  try {
    const [entries, count] = await Promise.all([
      listEntries({ sort, q: params.get("q") ?? "", limit }),
      communityCount(),
    ]);

    return NextResponse.json({ entries, count });
  } catch (error) {
    console.error("[community] could not read the ranking", error);
    return NextResponse.json(
      { error: "Could not load the community." },
      { status: 500 },
    );
  }
}
