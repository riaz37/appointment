import { prisma } from "@/lib/prisma";
import { SubscriptionTier } from "@prisma/client";
import { UserContext, isProvider } from "./rbac";

/**
 * Subscription tier hierarchy
 */
export const SUBSCRIPTION_TIERS = {
  FREE: 0,
  BASIC: 1,
  PROFESSIONAL: 2,
  ENTERPRISE: 3,
} as const;

/**
 * Check if user has a specific subscription tier or higher
 */
export function hasSubscriptionTier(
  user: UserContext | null,
  requiredTier: SubscriptionTier
): boolean {
  if (!user || !isProvider(user)) return false;
  if (!user.subscriptionTier) return false;

  return getTierLevel(user.subscriptionTier as SubscriptionTier) >= getTierLevel(requiredTier);
}

/**
 * Get subscription tier level (numeric)
 */
function getTierLevel(tier: SubscriptionTier): number {
  return SUBSCRIPTION_TIERS[tier] ?? 0;
}

/**
 * Check if provider subscription is active
 */
export async function isSubscriptionActive(user: UserContext | null): Promise<boolean> {
  if (!user || !user.providerId) return false;

  const provider = await prisma.provider.findUnique({
    where: { id: user.providerId },
    select: { subscriptionStatus: true },
  });

  return provider?.subscriptionStatus === "active";
}

/**
 * Get provider subscription info
 */
export async function getProviderSubscription(user: UserContext | null): Promise<{
  tier: SubscriptionTier;
  status: string | null;
  isActive: boolean;
} | null> {
  if (!user || !user.providerId) return null;

  const provider = await prisma.provider.findUnique({
    where: { id: user.providerId },
    select: { subscriptionTier: true, subscriptionStatus: true },
  });

  if (!provider) return null;

  return {
    tier: provider.subscriptionTier,
    status: provider.subscriptionStatus,
    isActive: provider.subscriptionStatus === "active",
  };
}

/**
 * Require specific subscription tier
 */
export async function requireSubscriptionTier(
  user: UserContext | null,
  requiredTier: SubscriptionTier
): Promise<UserContext> {
  if (!user || !isProvider(user)) {
    throw new Error("Provider subscription required");
  }

  if (!user.providerId) {
    throw new Error("Provider account not found");
  }

  if (!hasSubscriptionTier(user, requiredTier)) {
    throw new Error(`Subscription tier ${requiredTier} required`);
  }

  // Check if subscription is active
  const isActive = await isSubscriptionActive(user);
  if (!isActive) {
    throw new Error(`Subscription is not active. Current status: ${user.subscriptionStatus || "inactive"}`);
  }

  return user;
}

/**
 * Feature gating based on subscription tier
 */
export const SUBSCRIPTION_FEATURES = {
  AVAILABILITY_MANAGEMENT: SubscriptionTier.BASIC,
  ADVANCED_ANALYTICS: SubscriptionTier.BASIC,
  VOICE_ASSISTANT: SubscriptionTier.PROFESSIONAL,
  UNLIMITED_APPOINTMENTS: SubscriptionTier.PROFESSIONAL,
  CUSTOM_BRANDING: SubscriptionTier.PROFESSIONAL,
} as const;

/**
 * Check if user has access to a feature
 */
export async function hasFeatureAccess(
  user: UserContext | null,
  feature: keyof typeof SUBSCRIPTION_FEATURES
): Promise<boolean> {
  const requiredTier = SUBSCRIPTION_FEATURES[feature];
  return hasSubscriptionTier(user, requiredTier);
}

/**
 * Require feature access
 */
export async function requireFeatureAccess(
  user: UserContext | null,
  feature: keyof typeof SUBSCRIPTION_FEATURES
): Promise<UserContext> {
  const requiredTier = SUBSCRIPTION_FEATURES[feature];
  return requireSubscriptionTier(user, requiredTier);
}

/**
 * Check appointment limits for BASIC tier
 */
export const BASIC_APPOINTMENT_LIMIT = 50;

/**
 * Check if provider has exceeded appointment limit
 */
export async function checkAppointmentLimit(
  user: UserContext | null,
  providerId: string
): Promise<{ allowed: boolean; count: number; limit: number }> {
  if (!user || !isProvider(user)) {
    return { allowed: false, count: 0, limit: 0 };
  }

  const provider = await prisma.provider.findUnique({
    where: { id: providerId },
    select: { subscriptionTier: true },
  });

  if (!provider) {
    return { allowed: false, count: 0, limit: 0 };
  }

  // PROFESSIONAL and above have unlimited appointments
  if (hasSubscriptionTier(user, SubscriptionTier.PROFESSIONAL)) {
    return { allowed: true, count: 0, limit: Infinity };
  }

  // BASIC tier has limits - count appointments this month
  const now = new Date();
  const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
  const endOfMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0, 23, 59, 59);

  const appointmentCount = await prisma.appointment.count({
    where: {
      providerId,
      date: {
        gte: startOfMonth,
        lte: endOfMonth,
      },
      status: {
        in: ["CONFIRMED", "COMPLETED"],
      },
    },
  });

  const limit = BASIC_APPOINTMENT_LIMIT;
  return {
    allowed: appointmentCount < limit,
    count: appointmentCount,
    limit,
  };
}

