import { auth, signOut } from "@/auth";
import { AccountMenu } from "@/components/layout/account-menu";
import { SignInButton } from "@/components/auth/sign-in-button";

/**
 * The account control in the nav. A server component, so the session is read
 * on the server and no auth state is shipped to the browser — only the three
 * strings the menu actually renders.
 */
export async function Account() {
  const session = await auth();
  const user = session?.user;

  if (!user) {
    /* Opens the dialog over whatever page this is, and comes back to it. */
    return <SignInButton className="hidden sm:inline-flex" />;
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
