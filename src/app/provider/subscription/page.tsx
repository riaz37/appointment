import { PricingTable } from "@clerk/nextjs";
import Navbar from "@/components/Navbar";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { prisma } from "@/lib/prisma";
import { redirect } from "next/navigation";
import { requireProvider } from "@/lib/auth/rbac";

async function ProviderSubscriptionPage() {
  try {
    const user = await requireProvider();
    
    // Get provider to check subscription status
    const provider = await prisma.provider.findUnique({
      where: { id: user.providerId! },
    });

    if (!provider) {
      redirect("/provider/onboarding");
    }

    return (
      <div className="min-h-screen bg-background">
        <Navbar />

        <div className="max-w-7xl mx-auto px-6 py-8 pt-24">
          <div className="mb-8">
            <h1 className="text-3xl font-bold mb-2">Subscription Management</h1>
            <p className="text-muted-foreground">
              Choose a plan to manage your appointments and grow your business
            </p>
          </div>

          {/* Current Plan Status */}
          <Card className="mb-8">
            <CardHeader>
              <CardTitle>Current Subscription</CardTitle>
              <CardDescription>Your active plan status</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-2xl font-bold">{provider.subscriptionTier}</p>
                  <p className="text-sm text-muted-foreground mt-1">
                    Status: {provider.subscriptionStatus || "Active"}
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Clerk Pricing Table */}
          <div className="space-y-8">
            <PricingTable />
          </div>
        </div>
      </div>
    );
  } catch (error) {
    redirect("/provider/onboarding");
  }
}

export default ProviderSubscriptionPage;
