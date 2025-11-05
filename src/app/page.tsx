import CTA from "@/components/landing/CTA";
import Footer from "@/components/landing/Footer";
import Header from "@/components/landing/Header";
import Hero from "@/components/landing/Hero";
import HowItWorks from "@/components/landing/HowItWorks";
import PricingSection from "@/components/landing/PricingSection";
import WhatToAsk from "@/components/landing/WhatToAsk";
import { currentUser } from "@clerk/nextjs/server";
import { redirect } from "next/navigation";

export default async function Home() {
  const user = await currentUser();

  // Sync user via API (note: best practice is to use webhooks)
  if (user) {
    try {
      await fetch(`${process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000"}/api/users/sync`, {
        method: "POST",
      });
    } catch (error) {
      console.log("Failed to sync user", error);
    }
  }

  // redirect auth user to role-based dashboard
  if (user) {
    // Check user role and redirect accordingly
    try {
      const { getAuthenticatedUser } = await import("@/lib/auth/rbac");
      const authUser = await getAuthenticatedUser();
      
      if (authUser?.role === "PROVIDER") {
        redirect("/provider");
      } else if (authUser?.role === "ADMIN") {
        redirect("/admin");
      } else {
        redirect("/dashboard");
      }
    } catch (error) {
      // Fallback to customer dashboard
      redirect("/dashboard");
    }
  }

  return (
    <div className="min-h-screen bg-background">
      <Header />
      <Hero />
      <HowItWorks />
      <WhatToAsk />
      <PricingSection />
      <CTA />
      <Footer />
    </div>
  );
}
