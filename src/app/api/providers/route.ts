import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { generateAvatar } from "@/lib/utils";
import { Gender, SubscriptionTier } from "@prisma/client";
import { requireAuth, requireAdmin, canAccessProvider, requireProviderOwnership, isAdmin, isProvider } from "@/lib/auth/rbac";
import { handleApiError, NotFoundError, ForbiddenError, ValidationError } from "@/lib/errors/api-errors";

// GET /api/providers - Get all providers (with optional query params)
export async function GET(request: NextRequest) {
  try {
    const searchParams = request.nextUrl.searchParams;
    const providerId = searchParams.get("id");
    const clerkId = searchParams.get("clerkId");
    const availableOnly = searchParams.get("availableOnly") === "true";

    // Get single provider by ID - requires authorization for sensitive data
    if (providerId) {
      try {
        const user = await requireAuth();
        
        const provider = await prisma.provider.findUnique({
          where: { id: providerId },
          include: {
            _count: { select: { appointments: true } },
          },
        });

        if (!provider) {
          return NextResponse.json({ error: "Provider not found" }, { status: 404 });
        }

        // Verify user has access (admin can access all, provider can only access own)
        const hasAccess = isAdmin(user) || (isProvider(user) && user.providerId === providerId);
        
        if (!hasAccess) {
          // For public access, return limited data
          return NextResponse.json({
            id: provider.id,
            name: provider.name,
            email: provider.email,
            businessName: provider.businessName,
            serviceType: provider.serviceType,
            imageUrl: provider.imageUrl,
            isActive: provider.isActive,
            appointmentCount: provider._count.appointments,
            // Exclude sensitive fields like subscription details
          });
        }

        // Full access for authorized users
        return NextResponse.json({
          ...provider,
          appointmentCount: provider._count.appointments,
        });
      } catch (error) {
        // If auth fails, return public data
        const provider = await prisma.provider.findUnique({
          where: { id: providerId },
          include: {
            _count: { select: { appointments: true } },
          },
        });

        if (!provider) {
          return NextResponse.json({ error: "Provider not found" }, { status: 404 });
        }

        // Return public data only
        return NextResponse.json({
          id: provider.id,
          name: provider.name,
          email: provider.email,
          businessName: provider.businessName,
          serviceType: provider.serviceType,
          imageUrl: provider.imageUrl,
          isActive: provider.isActive,
          appointmentCount: provider._count.appointments,
        });
      }
    }

    // Get provider by Clerk ID
    if (clerkId) {
      const provider = await prisma.provider.findUnique({
        where: { clerkId },
        include: {
          appointments: {
            orderBy: { date: "desc" },
            take: 10,
          },
          _count: { select: { appointments: true } },
        },
      });

      if (!provider) {
        return NextResponse.json(null);
      }

      return NextResponse.json({
        ...provider,
        appointmentCount: provider._count.appointments,
      });
    }

    // Get all providers (filter by available if needed)
    const providers = await prisma.provider.findMany({
      where: availableOnly ? { isActive: true } : {},
      include: {
        _count: { select: { appointments: true } },
      },
      orderBy: availableOnly ? { name: "asc" } : { createdAt: "desc" },
    });

    return NextResponse.json(
      providers.map((provider) => ({
        ...provider,
        appointmentCount: provider._count.appointments,
      }))
    );
  } catch (error) {
    console.error("Error fetching providers:", error);
    const { status, body } = handleApiError(error);
    return NextResponse.json(body, { status });
  }
}

// POST /api/providers - Create a new provider
export async function POST(request: NextRequest) {
  try {
    const user = await requireAuth();
    const body = await request.json();
    const { name, email, phone, businessName, serviceType, gender, bio } = body;

    if (!name || !email) {
      return NextResponse.json(
        { error: "Name and email are required" },
        { status: 400 }
      );
    }

    // Check if provider already exists
    const existingProvider = await prisma.provider.findUnique({
      where: { email },
    });

    if (existingProvider) {
      return NextResponse.json(
        { error: "A provider with this email already exists" },
        { status: 409 }
      );
    }

    const provider = await prisma.provider.create({
      data: {
        clerkId: user.userId,
        name,
        email,
        phone: phone || "",
        businessName,
        serviceType: serviceType || "General",
        gender: gender || Gender.MALE,
        bio,
        imageUrl: generateAvatar(name, gender || Gender.MALE),
        subscriptionTier: SubscriptionTier.FREE,
        isActive: true,
      },
    });

    return NextResponse.json(provider, { status: 201 });
  } catch (error: any) {
    console.error("Error creating provider:", error);
    const { status, body } = handleApiError(error);
    return NextResponse.json(body, { status });
  }
}

// PATCH /api/providers - Update a provider
export async function PATCH(request: NextRequest) {
  try {
    const user = await requireAuth();
    const body = await request.json();
    const { id, name, email, phone, businessName, serviceType, bio, isActive, subscriptionTier, subscriptionStatus } = body;

    if (!id) {
      throw new ValidationError("Provider ID is required");
    }

    const currentProvider = await prisma.provider.findUnique({
      where: { id },
      select: { email: true, clerkId: true },
    });

    if (!currentProvider) {
      throw new NotFoundError("Provider not found");
    }

    // Check if user is authorized (owns the provider or is admin)
    const hasAccess = await canAccessProvider(user, id);
    if (!hasAccess) {
      throw new ForbiddenError("You don't have permission to update this provider");
    }

    // Check email uniqueness if email is changing
    if (email && email !== currentProvider.email) {
      const existingProvider = await prisma.provider.findUnique({
        where: { email },
      });

      if (existingProvider) {
        return NextResponse.json(
          { error: "A provider with this email already exists" },
          { status: 409 }
        );
      }
    }

    const provider = await prisma.provider.update({
      where: { id },
      data: {
        ...(name && { name }),
        ...(email && { email }),
        ...(phone && { phone }),
        ...(businessName !== undefined && { businessName }),
        ...(serviceType && { serviceType }),
        ...(bio !== undefined && { bio }),
        ...(isActive !== undefined && { isActive }),
        ...(subscriptionTier && { subscriptionTier }),
        ...(subscriptionStatus !== undefined && { subscriptionStatus }),
        ...(name && { imageUrl: generateAvatar(name, Gender.MALE) }), // Update avatar if name changes
      },
    });

    return NextResponse.json(provider);
  } catch (error: any) {
    console.error("Error updating provider:", error);
    const { status, body } = handleApiError(error);
    return NextResponse.json(body, { status });
  }
}

