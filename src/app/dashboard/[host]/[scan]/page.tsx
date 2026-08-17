import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { SiteNav } from "@/components/layout/site-nav";
import { Footer } from "@/components/layout/footer";
import { StoredReport } from "@/components/dashboard/stored-report";

/* Depends on the session, so it is never prerendered. */
export const dynamic = "force-dynamic";

export default async function StoredReportPage({
  params,
}: {
  params: Promise<{ host: string; scan: string }>;
}) {
  if (!(await auth())?.user) redirect("/signin?next=/dashboard");
  const { scan } = await params;

  return (
    <>
      <SiteNav />
      <main className="min-h-screen bg-offwhite">
        <StoredReport id={scan} />
      </main>
      <Footer />
    </>
  );
}
