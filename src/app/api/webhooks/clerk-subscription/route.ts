import { NextRequest, NextResponse } from "next/server";
import { Webhook } from "svix";
import { headers } from "next/headers";
import { prisma } from "@/lib/prisma";
import { SubscriptionTier } from "@prisma/client";
import { handleApiError, ValidationError } from "@/lib/errors/api-errors";

// Clerk webhook secret for subscription events
const WEBHOOK_SECRET = process.env.CLERK_WEBHOOK_SECRET || "";

// Map Clerk subscription/plan to our tier
function mapClerkPlanToTier(planId: string | null): SubscriptionTier {
  if (!planId) return SubscriptionTier.FREE;
  
  // Map based on your Clerk plan IDs (configure in Clerk Dashboard)
  const planIdLower = planId.toLowerCase();
  
  if (planIdLower.includes("basic")) {
    return SubscriptionTier.BASIC;
  }
  if (planIdLower.includes("professional") || planIdLower.includes("pro")) {
    return SubscriptionTier.PROFESSIONAL;
  }
  if (planIdLower.includes("enterprise")) {
    return SubscriptionTier.ENTERPRISE;
  }
  
  return SubscriptionTier.FREE;
}

// POST /api/webhooks/clerk-subscription - Handle Clerk subscription webhooks
export async function POST(request: NextRequest) {
  try {
    if (!WEBHOOK_SECRET) {
      console.warn("CLERK_WEBHOOK_SECRET not set, skipping webhook verification");
      // In development, you might want to allow webhooks without verification
      // In production, always verify webhooks
    }

    // Get the Svix headers for verification
    const headerPayload = await headers();
    const svix_id = headerPayload.get("svix-id");
    const svix_timestamp = headerPayload.get("svix-timestamp");
    const svix_signature = headerPayload.get("svix-signature");

    // Get the raw body
    const payload = await request.json();
    const body = JSON.stringify(payload);

    let evt: any;

    // Verify webhook if secret is set
    if (WEBHOOK_SECRET && svix_id && svix_timestamp && svix_signature) {
      try {
        const wh = new Webhook(WEBHOOK_SECRET);
        evt = wh.verify(body, {
          "svix-id": svix_id,
          "svix-timestamp": svix_timestamp,
          "svix-signature": svix_signature,
        }) as any;
      } catch (err) {
        console.error("Error verifying webhook:", err);
        throw new ValidationError("Invalid webhook signature");
      }
    } else {
      // In development, use payload directly
      evt = payload;
    }

    const eventType = evt.type;
    const eventData = evt.data;

    console.log("Clerk webhook event:", eventType, eventData);

    // Handle different subscription events
    switch (eventType) {
      case "subscription.created":
      case "subscription.updated": {
        // Extract user ID from the subscription
        const userId = eventData.user_id || eventData.userId || eventData.user?.id;
        const subscriptionStatus = eventData.status || "active";
        const planId = eventData.plan_id || eventData.planId || eventData.plan?.id;

        if (!userId) {
          console.error("No user ID in subscription event", eventData);
          break;
        }

        // Find provider by clerkId
        const provider = await prisma.provider.findUnique({
          where: { clerkId: userId },
        });

        if (provider) {
          const tier = mapClerkPlanToTier(planId);
          
          await prisma.provider.update({
            where: { id: provider.id },
            data: {
              subscriptionTier: tier,
              subscriptionStatus: subscriptionStatus,
            },
          });

          console.log(`Updated provider ${provider.id} subscription to ${tier} (${subscriptionStatus})`);
        } else {
          console.log(`Provider not found for user ${userId}`);
        }
        break;
      }

      case "subscription.deleted":
      case "subscription.cancelled": {
        const userId = eventData.user_id || eventData.userId || eventData.user?.id;

        if (!userId) {
          console.error("No user ID in subscription cancellation event");
          break;
        }

        const provider = await prisma.provider.findUnique({
          where: { clerkId: userId },
        });

        if (provider) {
          await prisma.provider.update({
            where: { id: provider.id },
            data: {
              subscriptionTier: SubscriptionTier.FREE,
              subscriptionStatus: "cancelled",
            },
          });

          console.log(`Cancelled subscription for provider ${provider.id}`);
        }
        break;
      }

      case "subscription.payment_failed":
      case "subscription.past_due": {
        const userId = eventData.user_id || eventData.userId || eventData.user?.id;

        if (!userId) {
          console.error("No user ID in payment failure event");
          break;
        }

        const provider = await prisma.provider.findUnique({
          where: { clerkId: userId },
        });

        if (provider) {
          await prisma.provider.update({
            where: { id: provider.id },
            data: {
              subscriptionStatus: "past_due",
            },
          });

          console.log(`Marked provider ${provider.id} subscription as past_due`);
        }
        break;
      }

      default:
        console.log(`Unhandled webhook event type: ${eventType}`);
    }

    return NextResponse.json({ received: true });
  } catch (error: any) {
    console.error("Error processing webhook:", error);
    const { status, body } = handleApiError(error);
    return NextResponse.json(body, { status });
  }
}

// GET endpoint for webhook verification (if needed)
export async function GET() {
  return NextResponse.json({
    message: "Clerk subscription webhook endpoint",
    status: "active",
  });
}

