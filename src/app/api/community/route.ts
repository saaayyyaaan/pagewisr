import { NextResponse } from "next/server";
import {
  communityCount,
  listEntries,
  type CommunitySort,
} from "@/lib/db/community";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const SORTS: CommunitySort[] = ["top", "new", "improved", "recent"];

const CACHE = "public, max-age=0, s-maxage=30, stale-while-revalidate=120";

/**
 * The public ranking.
 *
 * No session: everything here was published by the account that owns the site,
 * and the whole point of listing is to be seen. The payload carries the full
 * category scores because the compare tool works off this same list — two
 * sites side by side should not cost two more round trips.
 *
 * Scores are also all it carries. Nothing the report wrote is in the community
 * collection to begin with, so this endpoint has no filtering to do and no way
 * to get it wrong.
 *
 * Because there is no session in it, the answer is the same for everybody and
 * can be held at the edge. This is the one request the landing page makes
 * after paint — every visitor hits it, and without a cache every one of them
 * costs two round trips to Mongo for a list that changes when somebody
 * finishes a scan, which is not often. `s-maxage` is deliberately short so a
 * newly listed site still turns up while its owner is still looking, and
 * `stale-while-revalidate` means the refresh happens behind an already-served
 * response rather than in front of one.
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

    return NextResponse.json(
      { entries, count },
      { headers: { "cache-control": CACHE } },
    );
  } catch (error) {
    console.error("[community] could not read the ranking", error);
    /* A failure must not be the thing that gets cached for two minutes. */
    return NextResponse.json(
      { error: "Could not load the community." },
      { status: 500, headers: { "cache-control": "no-store" } },
    );
  }
}
