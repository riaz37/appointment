import { redirect } from "next/navigation";
import { getAuthenticatedUser } from "@/lib/auth/rbac";

/**
 * /pro page - Redirects to appropriate subscription page based on user role
 * - Providers → /provider/subscription (with current status)
 * - Non-providers → /provider/onboarding (to become a provider first)
 */
async function ProPage() {
  const user = await getAuthenticatedUser();

  if (!user) {
    redirect("/");
  }

  // If user is a provider, redirect to provider subscription page
  if (user.role === "PROVIDER") {
    redirect("/provider/subscription");
  }

  // If not a provider, redirect to onboarding to become one
  redirect("/provider/onboarding");
}

export default ProPage;
