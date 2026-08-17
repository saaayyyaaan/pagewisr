import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { Nav } from "@/components/layout/nav";
import { Account } from "@/components/layout/account";
import { Footer } from "@/components/layout/footer";
import { SiteHistory } from "@/components/dashboard/site";

/* Depends on the session, so it is never prerendered. */
export const dynamic = "force-dynamic";

export default async function SitePage({
  params,
}: {
  params: Promise<{ host: string }>;
}) {
  if (!(await auth())?.user) redirect("/signin?next=/dashboard");
  const { host } = await params;

  return (
    <>
      <Nav account={<Account />} />
      <main className="min-h-screen bg-offwhite">
        <SiteHistory host={decodeURIComponent(host)} />
      </main>
      <Footer />
    </>
  );
}
