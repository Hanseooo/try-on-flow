import {
  clerkClient,
  clerkMiddleware,
  createRouteMatcher,
} from "@clerk/nextjs/server";
import { NextResponse } from "next/server";

const isProtectedRoute = createRouteMatcher([
  "/dashboard(.*)",
  "/onboarding(.*)",
  "/tryon(.*)",
  "/wardrobe(.*)",
  "/profile(.*)",
]);

const isOnboardingRoute = createRouteMatcher(["/onboarding(.*)"]);
const requiresOnboardingRoute = createRouteMatcher([
  "/dashboard(.*)",
  "/tryon(.*)",
  "/wardrobe(.*)",
  "/profile(.*)",
]);

type SessionClaimsLike = {
  publicMetadata?: {
    onboardingComplete?: boolean;
  };
  public_metadata?: {
    onboarding_complete?: boolean;
  };
};

function isOnboardingComplete(sessionClaims: unknown): boolean {
  const claims = sessionClaims as SessionClaimsLike | undefined;

  return Boolean(
    claims?.publicMetadata?.onboardingComplete ??
      claims?.public_metadata?.onboarding_complete ??
      false
  );
}

async function resolveOnboardingCompleteState(
  userId: string,
  sessionClaims: unknown
): Promise<boolean | undefined> {
  const fromClaims = isOnboardingComplete(sessionClaims);

  if (fromClaims) {
    return true;
  }

  try {
    const client = await clerkClient();
    const user = await client.users.getUser(userId);
    const metadata = user.publicMetadata as {
      onboardingComplete?: boolean;
      onboarding_complete?: boolean;
    };

    if (typeof metadata.onboardingComplete === "boolean") {
      return metadata.onboardingComplete;
    }

    if (typeof metadata.onboarding_complete === "boolean") {
      return metadata.onboarding_complete;
    }
  } catch {
    return undefined;
  }

  return false;
}

export default clerkMiddleware(async (auth, req) => {
  const { userId, redirectToSignIn, sessionClaims } = await auth();

  if (isProtectedRoute(req) && !userId) {
    return redirectToSignIn({ returnBackUrl: req.url });
  }

  if (!userId) {
    return NextResponse.next();
  }

  const onboardingComplete = await resolveOnboardingCompleteState(
    userId,
    sessionClaims
  );

  if (isOnboardingRoute(req) && onboardingComplete === true) {
    return NextResponse.redirect(new URL("/dashboard", req.url));
  }

  if (requiresOnboardingRoute(req) && onboardingComplete === false) {
    return NextResponse.redirect(new URL("/onboarding", req.url));
  }

  return NextResponse.next();
});

export const config = {
  matcher: [
    "/((?!_next|[^?]*\\.(?:html?|css|js(?!on)|jpe?g|png|gif|svg|ttf|woff2?|ico|csv|docx?|xlsx?|zip|webmanifest)).*)",
    "/(api|trpc)(.*)",
  ],
};
