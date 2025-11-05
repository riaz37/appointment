import { redirect } from "next/navigation";
import { requireProvider } from "@/lib/auth/rbac";
import { prisma } from "@/lib/prisma";
import ProviderDashboardClient from "./ProviderDashboardClient";

async function ProviderPage() {
  try {
    const user = await requireProvider();
    
    // Get provider data
    const provider = await prisma.provider.findUnique({
      where: { id: user.providerId! },
    });

    if (!provider) {
      redirect("/provider/onboarding");
    }

    return <ProviderDashboardClient provider={provider} />;
  } catch (error) {
    // Redirect to onboarding if not a provider
    redirect("/provider/onboarding");
  }
}

export default ProviderPage;

