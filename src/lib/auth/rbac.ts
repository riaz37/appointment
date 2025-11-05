import { auth } from "@clerk/nextjs/server";
import { prisma } from "@/lib/prisma";

export type Role = "CUSTOMER" | "ADMIN" | "PROVIDER";

export interface UserContext {
  userId: string;
  role: Role;
  providerId?: string;
  subscriptionTier?: import("@prisma/client").SubscriptionTier;
  subscriptionStatus?: string | null;
  userRecord?: {
    id: string;
    role: "CUSTOMER" | "ADMIN";
  };
}

/**
 * Get authenticated user context with role information
 */
export async function getAuthenticatedUser(): Promise<UserContext | null> {
  try {
    const { userId } = await auth();
    if (!userId) return null;

    // Check user table first (for ADMIN role - highest priority)
    const user = await prisma.user.findUnique({
      where: { clerkId: userId },
      select: { id: true, role: true },
    });

    // If user is ADMIN, return ADMIN role (highest priority)
    if (user && user.role === "ADMIN") {
      return {
        userId,
        role: "ADMIN",
        userRecord: {
          id: user.id,
          role: user.role,
        },
      };
    }

    // Check if user is a provider
    const provider = await prisma.provider.findUnique({
      where: { clerkId: userId },
      select: { 
        id: true, 
        isActive: true,
        subscriptionTier: true,
        subscriptionStatus: true,
      },
    });

    if (provider) {
      return {
        userId,
        role: "PROVIDER",
        providerId: provider.id,
        subscriptionTier: provider.subscriptionTier,
        subscriptionStatus: provider.subscriptionStatus,
      };
    }

    // If user exists in users table but not admin/provider
    if (user) {
      return {
        userId,
        role: "CUSTOMER",
        userRecord: {
          id: user.id,
          role: user.role,
        },
      };
    }

    // User exists in Clerk but not in our DB yet
    return {
      userId,
      role: "CUSTOMER",
    };
  } catch (error) {
    console.error("Error getting authenticated user:", error);
    return null;
  }
}

/**
 * Check if user has required role(s)
 */
export function hasRole(user: UserContext | null, roles: Role | Role[]): boolean {
  if (!user) return false;
  const requiredRoles = Array.isArray(roles) ? roles : [roles];
  return requiredRoles.includes(user.role);
}

/**
 * Check if user is admin
 */
export function isAdmin(user: UserContext | null): boolean {
  return hasRole(user, "ADMIN");
}

/**
 * Check if user is provider
 */
export function isProvider(user: UserContext | null): boolean {
  return hasRole(user, "PROVIDER");
}

/**
 * Check if user is customer
 */
export function isCustomer(user: UserContext | null): boolean {
  return hasRole(user, "CUSTOMER");
}

/**
 * Check if user owns a provider account
 */
export function ownsProvider(user: UserContext | null, providerId: string): boolean {
  if (!user || !user.providerId) return false;
  return user.providerId === providerId;
}

/**
 * Check if user owns an appointment (as customer or provider)
 */
export async function ownsAppointment(
  user: UserContext | null,
  appointmentId: string
): Promise<boolean> {
  if (!user) return false;

  const appointment = await prisma.appointment.findUnique({
    where: { id: appointmentId },
    include: {
      provider: { select: { clerkId: true } },
      customer: { select: { clerkId: true } },
    },
  });

  if (!appointment) return false;

  // Admin can access all
  if (isAdmin(user)) return true;

  // Provider owns if it's their appointment
  if (appointment.provider.clerkId === user.userId) return true;

  // Customer owns if it's their appointment
  if (appointment.customer?.clerkId === user.userId) return true;

  return false;
}

/**
 * Require authentication - throws if not authenticated
 */
export async function requireAuth(): Promise<UserContext> {
  const user = await getAuthenticatedUser();
  if (!user) {
    throw new Error("Unauthorized");
  }
  return user;
}

/**
 * Require specific role - throws if user doesn't have role
 */
export async function requireRole(roles: Role | Role[]): Promise<UserContext> {
  const user = await requireAuth();
  if (!hasRole(user, roles)) {
    throw new Error("Forbidden");
  }
  return user;
}

/**
 * Require admin role
 */
export async function requireAdmin(): Promise<UserContext> {
  return requireRole("ADMIN");
}

/**
 * Require provider role
 */
export async function requireProvider(): Promise<UserContext> {
  const user = await requireRole("PROVIDER");
  if (!user.providerId) {
    throw new Error("Provider account not found");
  }
  return user;
}

/**
 * Check if user can access a specific provider's data
 */
export async function canAccessProvider(
  user: UserContext | null,
  providerId: string
): Promise<boolean> {
  if (!user) return false;

  // Admin can access all
  if (isAdmin(user)) return true;

  // Provider can only access their own data
  if (isProvider(user)) {
    return ownsProvider(user, providerId);
  }

  return false;
}

/**
 * Require provider ownership
 */
export async function requireProviderOwnership(providerId: string): Promise<UserContext> {
  const user = await requireProvider();
  
  if (!ownsProvider(user, providerId)) {
    throw new Error("Forbidden: You don't own this provider account");
  }

  return user;
}

