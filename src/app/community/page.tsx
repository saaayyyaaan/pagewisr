import type { Metadata } from "next";
import { Nav } from "@/components/layout/nav";
import { Account } from "@/components/layout/account";
import { Footer } from "@/components/layout/footer";
import { CommunityBrowse } from "@/components/community/browse";

export const metadata: Metadata = {
  title: "Community",
  description:
    "Every website whose owner chose to be listed, scored on the same standard — ranked by score, by newest, and by biggest improvement. Compare any two side by side.",
};

export default function CommunityPage() {
  return (
    <>
      <Nav account={<Account />} />
      <main className="min-h-screen bg-offwhite">
        <CommunityBrowse />
      </main>
      <Footer />
    </>
  );
}
