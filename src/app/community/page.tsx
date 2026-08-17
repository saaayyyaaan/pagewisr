import type { Metadata } from "next";
import { SiteNav } from "@/components/layout/site-nav";
import { Footer } from "@/components/layout/footer";
import { CommunityBrowse } from "@/components/community/browse";
import { JsonLd } from "@/components/seo/json-ld";
import { breadcrumbLd, graph, rankingLd } from "@/lib/seo";
import { listEntries } from "@/lib/db/community";

export const metadata: Metadata = {
  alternates: { canonical: "/community" },
  title: "Community",
  description:
    "Every website whose owner chose to be listed, scored on the same standard — ranked by score, by newest, and by biggest improvement. Compare any two side by side.",
};

export default async function CommunityPage() {
  /* Read per request, because this page cannot be cached anyway — the nav
     above it reads the session, which makes the whole route dynamic. One
     sorted, indexed, capped query. Fifty is far more than a crawler needs to
     understand what the page is; the visible list still loads all of them
     from the API as before.

     A ranking nobody can see is still better than a page that fails to render
     because Mongo blinked, hence the catch. */
  const entries = await listEntries({ sort: "top", limit: 50 }).catch(() => []);

  return (
    <>
      <JsonLd
        data={graph(
          rankingLd(entries),
          breadcrumbLd([{ name: "Community", path: "/community" }]),
        )}
      />

      <SiteNav />
      <main className="min-h-screen bg-offwhite">
        <CommunityBrowse />
      </main>
      <Footer />
    </>
  );
}
