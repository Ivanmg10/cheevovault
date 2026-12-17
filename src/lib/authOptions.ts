import CredentialsProvider from "next-auth/providers/credentials";
import bcrypt from "bcrypt";
import type { NextAuthOptions, Session } from "next-auth";
import type { JWT } from "next-auth/jwt";
import { clientAddress, reserveAttempt } from "@/lib/attemptLimit";
import { readTicket, ticketFromCookieHeader } from "@/lib/steamLogin";
import { loadUser, loadUserBySteamLogin, loadUserByUsername, loadUserSynced, passwordVersion, type UserRecord } from "@/lib/userRecord";

export const SESSION_REVOKED = "session-revoked";
export const TOO_MANY_ATTEMPTS = "too-many-attempts";
const SESSION_DAYS = 14;

// Compared against when the username does not exist, so a wrong username
// takes as long to reject as a wrong password.
const DUMMY_HASH = "$2b$12$OHdczSP7rxt/DGdKG9CL8uLHmqCqG/wZ.VGxo3Y0h1k59R.06f3EW";

/** What the token carries, always rebuilt from the users row, never from the browser. */
function tokenFields(row: UserRecord) {
  return {
    id: String(row.id),
    name: row.username,
    theme: row.theme,
    avatar: row.avatar ?? undefined,
    rausername: row.rausername ?? undefined,
    raLinked: Boolean(row.rausername && row.raid),
    steamid: row.steamid ?? undefined,
    steamusername: row.steamusername ?? undefined,
    psnaccountid: row.psnaccountid ?? undefined,
    psnusername: row.psnusername ?? undefined,
    psnVerified: Boolean(row.psn_verified_at),
    xboxxuid: row.xboxxuid ?? undefined,
    xboxgamertag: row.xboxgamertag ?? undefined,
    email: row.email ?? undefined,
    emailVerified: Boolean(row.email_verified_at),
    admin: row.admin === true,
    raUser: row.raUser ?? null,
    location: row.location ?? null,
    description: row.description ?? null,
    gender: row.gender ?? null,
    genderPublic: row.gender_public === true,
    profilePublic: row.profile_public !== false,
    showPresence: row.show_presence !== false,
    favorite_game: row.favorite_game ?? null,
    favorite_steam_game: row.favorite_steam_game ?? null,
    favorite_psn_game: row.favorite_psn_game ?? null,
    favorite_xbox_game: row.favorite_xbox_game ?? null,
    pwv: passwordVersion(row.password),
  };
}

/** The session's fields, copied from the token without a database read. */
function sessionFromToken(session: Session, token: JWT): Session {
  if (token) {
    session.user.id = token.id
    session.user.theme = token.theme
    session.user.name = token.name
    session.user.avatar = token.avatar
    session.user.rausername = token.rausername
    session.user.raLinked = token.raLinked === true
    session.user.steamid = token.steamid
    session.user.steamusername = token.steamusername
    session.user.psnaccountid = token.psnaccountid
    session.user.psnusername = token.psnusername
    session.user.psnVerified = token.psnVerified === true
    session.user.xboxxuid = token.xboxxuid
    session.user.xboxgamertag = token.xboxgamertag
    session.user.email = token.email ?? undefined
    session.user.emailVerified = token.emailVerified === true
    session.user.admin = token.admin
    session.user.raUser = token.raUser
    session.user.location = token.location
    session.user.description = token.description
    session.user.gender = token.gender
    session.user.genderPublic = token.genderPublic
    session.user.profilePublic = token.profilePublic
    session.user.showPresence = token.showPresence
    session.user.favorite_game = token.favorite_game
    session.user.favorite_steam_game = token.favorite_steam_game
    session.user.favorite_psn_game = token.favorite_psn_game
    session.user.favorite_xbox_game = token.favorite_xbox_game
  }
  return session
}

export const authOptions: NextAuthOptions = {
  providers: [
    CredentialsProvider({
      name: "Credentials",
      credentials: {
        username: { label: "Username", type: "text" },
        password: { label: "Password", type: "password" },
      },
      async authorize(credentials, req) {
        const username = credentials?.username;
        const password = credentials?.password;
        if (typeof username !== "string" || typeof password !== "string" || !username || !password) {
          return null;
        }

        const ip = clientAddress(req?.headers ?? {});
        const accountKey = `${ip}:${username.toLowerCase()}`;
        const perAccount = await reserveAttempt("login", accountKey);
        const perAddress = await reserveAttempt("login-ip", ip);
        const forget = () => Promise.all([perAccount.release(), perAddress.release()]);
        if (!perAccount.allowed || !perAddress.allowed) {
          await forget();
          throw new Error(TOO_MANY_ATTEMPTS);
        }

        const user = await loadUserByUsername(username);
        const valid = await bcrypt.compare(password, user?.password ?? DUMMY_HASH);
        if (!user || !valid) return null;

        await forget();
        return { ...tokenFields(user), syncedAt: Date.now() };
      },
    }),
    // Sign in with Steam: the proof is the ticket cookie the Steam callback left
    // (src/lib/steamLogin.ts), never anything the browser sends in the body.
    CredentialsProvider({
      id: "steam",
      name: "Steam",
      credentials: {},
      async authorize(_credentials, req) {
        const steamid = readTicket(ticketFromCookieHeader(req?.headers?.cookie));
        if (!steamid) return null;
        const user = await loadUserBySteamLogin(steamid);
        return user ? { ...tokenFields(user), syncedAt: Date.now() } : null;
      },
    }),
  ],
  session: {
    strategy: "jwt",
    maxAge: SESSION_DAYS * 24 * 60 * 60,
  },
  callbacks: {
    /**
     * Signing in copies the users row into the token. After that, every read
     * of the session re-reads the row: an update() from the browser only asks
     * for that re-read, and whatever data it sends is ignored — otherwise
     * anyone could put any Steam or RA account, or anything else, in their
     * own session. A row that is gone, or a password that changed since the
     * token was issued, ends the session.
     */
    async jwt({ token, user, trigger }) {
      if (user) return { ...token, ...(user as unknown as Partial<JWT>) };

      let row: UserRecord | null;
      let syncedAt: number;
      try {
        ({ row, at: syncedAt } = await loadUserSynced(token.id, {
          fresh: trigger === "update",
          // Never older than what the token already holds (see userRecord).
          notBefore: token.syncedAt ?? 0,
        }));
      } catch (err) {
        // A database blip should not sign everyone out; the token stands as it was.
        console.error("[auth] could not refresh the session", err);
        return token;
      }

      if (!row || !token.pwv || passwordVersion(row.password) !== token.pwv) {
        throw new Error(SESSION_REVOKED);
      }
      // raid: undefined drops the key from a token issued when it was still carried there.
      return { ...token, ...tokenFields(row), raid: undefined, syncedAt };
    },
    async session({ session, token }) {
      const s = sessionFromToken(session, token)
      if (token) {
        try {
          s.user.raid = (await loadUser(token.id))?.raid ?? undefined
        } catch (err) {
          // A database blip should not sign anyone out. The server's routes then read the key as missing.
          console.error('[auth] could not read the RA key for the session', err)
        }
      }
      return s
    },
  },
  logger: {
    error(code, metadata) {
      // A revoked session is the expected way out, not a server fault.
      const message = (metadata as { message?: string } | undefined)?.message;
      if (code === "JWT_SESSION_ERROR" && message === SESSION_REVOKED) return;
      console.error(`[next-auth][error][${code}]`, metadata);
    },
  },
  secret: process.env.NEXTAUTH_SECRET,
  pages: {
    signIn: "/authPage",
  },
};

/**
 * The session the route handler serves the browser never carries the RA API key.
 * The key signs calls made on the server, where getServerSession(authOptions) still
 * sees it, and has no business in the browser, where any script on the page could
 * read it. The session callback never waits on the database, so a blip cannot turn
 * a signed-in browser into a signed-out one (#239).
 */
export const authHandlerOptions: NextAuthOptions = {
  ...authOptions,
  callbacks: {
    ...authOptions.callbacks,
    async session(params) {
      return sessionFromToken(params.session, params.token)
    },
  },
};
