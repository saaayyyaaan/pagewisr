import Link from "next/link";
import { auth, signOut } from "@/auth";
import { AccountMenu } from "@/components/layout/account-menu";

/**
 * The account control in the nav. A server component, so the session is read
 * on the server and no auth state is shipped to the browser — only the three
 * strings the menu actually renders.
 */
export async function Account() {
  const session = await auth();
  const user = session?.user;

  if (!user) {
    return (
      <Link
        href="/signin"
        className="hidden h-[32px] shrink-0 items-center rounded-[7px] bg-white px-3.5 text-[11.5px] font-medium tracking-[-0.01em] whitespace-nowrap text-ink transition-colors duration-300 hover:bg-paper sm:inline-flex"
      >
        Sign in
      </Link>
    );
  }

  return (
    <AccountMenu
      name={user.name ?? null}
      email={user.email ?? null}
      image={user.image ?? null}
      signOutAction={async () => {
        "use server";
        await signOut({ redirectTo: "/" });
      }}
    />
  );
}
