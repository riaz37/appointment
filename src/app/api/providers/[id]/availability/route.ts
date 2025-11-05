import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireProviderOwnership } from "@/lib/auth/rbac";
import { requireFeatureAccess } from "@/lib/auth/subscription";
import { handleApiError } from "@/lib/errors/api-errors";

// GET /api/providers/[id]/availability - Get availability slots for a provider
export async function GET(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const providerId = params.id;

    const slots = await prisma.availabilitySlot.findMany({
      where: { providerId },
      orderBy: { dayOfWeek: "asc" },
    });

    return NextResponse.json(slots);
  } catch (error) {
    console.error("Error fetching availability:", error);
    return NextResponse.json(
      { error: "Failed to fetch availability" },
      { status: 500 }
    );
  }
}

// POST /api/providers/[id]/availability - Update availability slots
export async function POST(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const providerId = params.id;

    // Require provider ownership and BASIC subscription with active status
    const user = await requireProviderOwnership(providerId);
    await requireFeatureAccess(user, "AVAILABILITY_MANAGEMENT");
    
    // Verify subscription is active
    const provider = await prisma.provider.findUnique({
      where: { id: providerId },
      select: { subscriptionStatus: true },
    });
    
    if (provider?.subscriptionStatus !== "active") {
      throw new PaymentRequiredError(
        "Active subscription required to manage availability"
      );
    }

    const body = await request.json();
    const { slots } = body;

    if (!Array.isArray(slots)) {
      return NextResponse.json(
        { error: "Invalid slots format" },
        { status: 400 }
      );
    }

    // Delete existing slots
    await prisma.availabilitySlot.deleteMany({
      where: { providerId },
    });

    // Create new slots
    const createdSlots = await prisma.availabilitySlot.createMany({
      data: slots.map((slot: any) => ({
        providerId,
        dayOfWeek: slot.dayOfWeek,
        startTime: slot.startTime,
        endTime: slot.endTime,
        isAvailable: slot.isAvailable,
      })),
    });

    return NextResponse.json({ success: true, count: createdSlots.count });
  } catch (error: any) {
    console.error("Error updating availability:", error);
    const { status, body } = handleApiError(error);
    return NextResponse.json(body, { status });
  }
}

