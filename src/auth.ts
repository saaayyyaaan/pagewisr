import NextAuth from "next-auth";
import Google from "next-auth/providers/google";
import { MongoDBAdapter } from "@auth/mongodb-adapter";
import { mongo } from "@/lib/db/mongo";

/**
 * Google is the only way in.
 *
 * Sessions are JWTs rather than database rows: every request that needs the
 * user is a Route Handler that already talks to Mongo for its own data, and a
 * second round trip per request to read a session buys nothing. The adapter
 * still writes users and accounts, so there is a real user record to own the
 * scans.
 */
/**
 * Whether Google sign-in can actually work. Without this the app happily
 * redirects to Google with an empty client_id, and Google answers with
 * "Access blocked: Authorization Error", which says nothing about the real
 * cause being an unset environment variable.
 */
export const googleConfigured = Boolean(
  process.env.AUTH_GOOGLE_ID && process.env.AUTH_GOOGLE_SECRET,
);

export const { handlers, auth, signIn, signOut } = NextAuth({
  /* The function, not a resolved promise. The adapter holds whatever it is
     given for the life of the process, and a promise that has already
     rejected keeps rejecting — so handing it a promise meant one failed
     connection at boot broke sign-in until the server was restarted. Calling
     `mongo()` each time lets it pick up a reconnection. */
  adapter: MongoDBAdapter(mongo, {
    databaseName: process.env.MONGODB_DB || "pagewisr",
  }),
  providers: [
    Google({
      clientId: process.env.AUTH_GOOGLE_ID,
      clientSecret: process.env.AUTH_GOOGLE_SECRET,
      /* Ask for the refresh token so a long-lived session survives. */
      authorization: {
        params: { prompt: "consent", access_type: "offline", response_type: "code" },
      },
    }),
  ],
  session: { strategy: "jwt" },
  pages: { signIn: "/signin" },
  callbacks: {
    jwt({ token, user }) {
      if (user?.id) token.uid = user.id;
      return token;
    },
    session({ session, token }) {
      if (token.uid && session.user) {
        session.user.id = token.uid as string;
      }
      return session;
    },
    redirect({ url, baseUrl }) {
      if (url.startsWith("/")) {
        return `${baseUrl}${url}`;
      }
      try {
        const parsed = new URL(url);
        if (
          parsed.hostname === "pagewisr.com" ||
          parsed.hostname === "www.pagewisr.com" ||
          parsed.hostname.endsWith(".pagewisr.com") ||
          parsed.hostname === "localhost"
        ) {
          return url;
        }
      } catch {
        // fallback
      }
      return baseUrl;
    },
  },
  trustHost: true,
});

/** The signed-in user's id, or null. The one place ownership is decided. */
export async function currentUserId(): Promise<string | null> {
  const session = await auth();
  return session?.user?.id ?? null;
}
