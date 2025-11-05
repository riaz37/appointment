import { clerkMiddleware, createRouteMatcher } from "@clerk/nextjs/server";

// Define public routes that don't require authentication
const isPublicRoute = createRouteMatcher([
  "/", // Landing page - public
  "/api/vapi-get-user-appointments",
  "/api/vapi-book-appointment",
  "/api/vapi-get-doctors", // Keep for backward compatibility
  "/api/vapi-get-providers",
  "/api/vapi-get-available-times",
  "/api/send-appointment-email",
  "/api/webhooks/clerk-subscription", // Webhook endpoint (public, verified by signature)
]);

// Protect all routes except public ones
export default clerkMiddleware(async (auth, req) => {
  if (!isPublicRoute(req)) {
    await auth.protect();
  }
});

export const config = {
  matcher: [
    // Skip Next.js internals and all static files, unless found in search params
    "/((?!_next|[^?]*\\.(?:html?|css|js(?!on)|jpe?g|webp|png|gif|svg|ttf|woff2?|ico|csv|docx?|xlsx?|zip|webmanifest)).*)",
    // Always run for API routes
    "/(api|trpc)(.*)",
  ],
};
