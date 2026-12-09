import { NextRequest } from "next/server";

export function isClerkConfigured(): boolean {
  const pub = process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY;
  const sec = process.env.CLERK_SECRET_KEY;
  return Boolean(
    pub &&
      sec &&
      !pub.includes("placeholder") &&
      !sec.includes("placeholder") &&
      pub.startsWith("pk_")
  );
}

/**
 * Resolves the authenticated user ID on the server.
 * Uses Clerk auth() when Clerk credentials are configured; otherwise falls back to guest/demo user.
 */
export async function getAuthenticatedUserId(req?: NextRequest): Promise<string> {
  if (isClerkConfigured()) {
    try {
      const { auth } = await import("@clerk/nextjs/server");
      const session = await auth();
      if (session?.userId) {
        return session.userId;
      }
    } catch (err) {
      console.warn("Clerk auth lookup fallback:", err);
    }
  }

  const headerUser = req?.headers.get("x-user-id");
  return headerUser || "user_demo";
}
