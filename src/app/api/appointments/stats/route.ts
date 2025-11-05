import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAuth, isProvider, isAdmin } from "@/lib/auth/rbac";
import { handleApiError } from "@/lib/errors/api-errors";

// GET /api/appointments/stats?userId=xxx or ?providerId=xxx
export async function GET(request: NextRequest) {
  try {
    const searchParams = request.nextUrl.searchParams;
    const userId = searchParams.get("userId");
    const providerId = searchParams.get("providerId");

    // Get customer stats by userId - requires authorization
    if (userId) {
      try {
        const authUser = await requireAuth();
        
        // Verify user has access to this customer's stats
        const user = await prisma.user.findUnique({ 
          where: { id: userId },
          select: { id: true, clerkId: true },
        });
        
        if (!user) {
          return NextResponse.json({ error: "User not found" }, { status: 404 });
        }

        // Admin can access all, customer can only access own stats
        const hasAccess = isAdmin(authUser) || user.clerkId === authUser.userId;
        
        if (!hasAccess) {
          return NextResponse.json({ error: "Forbidden" }, { status: 403 });
        }

        const [totalCount, completedCount] = await Promise.all([
          prisma.appointment.count({
            where: { customerId: user.id },
          }),
          prisma.appointment.count({
            where: {
              customerId: user.id,
              status: "COMPLETED",
            },
          }),
        ]);

        return NextResponse.json({
          totalAppointments: totalCount,
          completedAppointments: completedCount,
        });
      } catch (error) {
        const { status, body } = handleApiError(error);
        return NextResponse.json(body, { status });
      }
    }

    // Get provider stats - requires authorization
    if (providerId) {
      try {
        const user = await requireAuth();
        
        // Verify user has access to this provider's stats
        const provider = await prisma.provider.findUnique({
          where: { id: providerId },
          select: { clerkId: true },
        });

        if (!provider) {
          return NextResponse.json({ error: "Provider not found" }, { status: 404 });
        }

        // Admin can access all, provider can only access own stats
        const hasAccess = isAdmin(user) || (isProvider(user) && user.providerId === providerId);
        
        if (!hasAccess) {
          return NextResponse.json({ error: "Forbidden" }, { status: 403 });
        }

        const [totalCount, completedCount, confirmedCount] = await Promise.all([
          prisma.appointment.count({
            where: { providerId },
          }),
          prisma.appointment.count({
            where: {
              providerId,
              status: "COMPLETED",
            },
          }),
          prisma.appointment.count({
            where: {
              providerId,
              status: "CONFIRMED",
            },
          }),
        ]);

        return NextResponse.json({
          totalAppointments: totalCount,
          completedAppointments: completedCount,
          confirmedAppointments: confirmedCount,
        });
      } catch (error) {
        const { status, body } = handleApiError(error);
        return NextResponse.json(body, { status });
      }
    }

    // Get stats for authenticated user
    const user = await requireAuth();
    
    // Get user record for customer stats
    const userRecord = await prisma.user.findUnique({ 
      where: { clerkId: user.userId },
      select: { id: true },
    });

    if (!userRecord) {
      return NextResponse.json({ error: "User not found" }, { status: 404 });
    }

    const [totalCount, completedCount] = await Promise.all([
      prisma.appointment.count({
        where: { customerId: userRecord.id },
      }),
      prisma.appointment.count({
        where: {
          customerId: userRecord.id,
          status: "COMPLETED",
        },
      }),
    ]);

    return NextResponse.json({
      totalAppointments: totalCount,
      completedAppointments: completedCount,
    });
  } catch (error) {
    console.error("Error fetching appointment stats:", error);
    const { status, body } = handleApiError(error);
    return NextResponse.json(body, { status });
  }
}

