import { redirect } from "next/navigation";
import Navbar from "@/components/Navbar";
import FeatureCards from "@/components/voice/FeatureCards";
import ProPlanRequired from "@/components/voice/ProPlanRequired";
import VapiWidget from "@/components/voice/VapiWidget";
import WelcomeSection from "@/components/voice/WelcomeSection";
import { getAuthenticatedUser } from "@/lib/auth/rbac";
import { hasFeatureAccess } from "@/lib/auth/subscription";

/**
 * Voice Assistant Page (Customer Feature Only)
 * 
 * This page is for CUSTOMERS ONLY to use the AI voice assistant.
 * Providers and admins are redirected to their dashboards.
 * 
 * Route: /voice
 * Access: Customers only (with PROFESSIONAL subscription)
 */
async function VoicePage() {
  const user = await getAuthenticatedUser();

  // Redirect unauthenticated users
  if (!user) {
    redirect("/");
  }

  // Redirect providers to their dashboard (voice assistant is customer feature)
  if (user.role === "PROVIDER") {
    redirect("/provider");
  }

  // Redirect admins to admin dashboard
  if (user.role === "ADMIN") {
    redirect("/admin");
  }
  
  // Check if user has PROFESSIONAL subscription for voice assistant
  const hasAccess = await hasFeatureAccess(user, "VOICE_ASSISTANT");

  if (!hasAccess) return <ProPlanRequired />;

  return (
    <div className="min-h-screen bg-background">
      <Navbar />

      <div className="max-w-7xl mx-auto px-6 py-8 pt-24">
        <WelcomeSection />
        <FeatureCards />
      </div>

      <VapiWidget />
    </div>
  );
}

export default VoicePage;
