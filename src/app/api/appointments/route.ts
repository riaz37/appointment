import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { AppointmentStatus, SubscriptionTier } from "@prisma/client";
import { requireAdmin, ownsAppointment, requireAuth, isProvider, getAuthenticatedUser } from "@/lib/auth/rbac";
import { checkAppointmentLimit } from "@/lib/auth/subscription";
import { handleApiError, ValidationError, ForbiddenError, PaymentRequiredError } from "@/lib/errors/api-errors";

function transformAppointment(appointment: any) {
  return {
    ...appointment,
    customerName: appointment.customer
      ? `${appointment.customer.firstName || ""} ${appointment.customer.lastName || ""}`.trim()
      : appointment.customerName || "Guest",
    customerEmail: appointment.customer?.email || appointment.customerEmail,
    providerName: appointment.provider.name,
    providerImageUrl: appointment.provider.imageUrl || "",
    businessName: appointment.provider.businessName || appointment.provider.name,
    date: appointment.date.toISOString().split("T")[0],
  };
}

// GET /api/appointments - Get appointments (with optional filters)
export async function GET(request: NextRequest) {
  try {
    const searchParams = request.nextUrl.searchParams;
    const providerId = searchParams.get("providerId");
    const email = searchParams.get("email");
    const userId = searchParams.get("userId");

    // Get appointments for a specific provider
    if (providerId) {
      // Verify user has access to this provider's appointments
      const user = await getAuthenticatedUser();
      
      // If user is a provider, ensure they can only access their own appointments
      if (user && user.role === "PROVIDER") {
        if (user.providerId !== providerId) {
          return NextResponse.json(
            { error: "Forbidden: You can only access your own appointments" },
            { status: 403 }
          );
        }
      }
      // Admins can access any provider's appointments
      // Customers cannot query provider appointments directly

      const appointments = await prisma.appointment.findMany({
        where: { providerId },
        include: {
          customer: {
            select: {
              firstName: true,
              lastName: true,
              email: true,
            },
          },
          provider: { select: { name: true, imageUrl: true, businessName: true } },
        },
        orderBy: { createdAt: "desc" },
      });

      return NextResponse.json(appointments.map(transformAppointment));
    }

    // Get customer appointments (public access when email is provided)
    if (email || userId) {
      let whereClause: any = {};

      if (userId) {
        whereClause.customerId = userId;
      } else if (email) {
        whereClause.customerEmail = email;
      }

      const appointments = await prisma.appointment.findMany({
        where: whereClause,
        include: {
          customer: { select: { firstName: true, lastName: true, email: true } },
          provider: { select: { name: true, imageUrl: true, businessName: true } },
        },
        orderBy: [{ date: "asc" }, { time: "asc" }],
      });

      return NextResponse.json(appointments.map(transformAppointment));
    }

    // Get all appointments (admin only) - requires authentication
    try {
      await requireAdmin();

      const appointments = await prisma.appointment.findMany({
        include: {
          customer: {
            select: {
              firstName: true,
              lastName: true,
              email: true,
            },
          },
          provider: { select: { name: true, imageUrl: true, businessName: true } },
        },
        orderBy: { createdAt: "desc" },
      });

      return NextResponse.json(appointments.map(transformAppointment));
    } catch (authError) {
      const { status, body } = handleApiError(authError);
      return NextResponse.json(body, { status });
    }

  } catch (error) {
    console.error("Error fetching appointments:", error);
    const { status, body } = handleApiError(error);
    return NextResponse.json(body, { status });
  }
}

// POST /api/appointments - Book a new appointment
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { providerId, date, time, reason, customerEmail, customerName, customerPhone, customerId } = body;

    if (!providerId || !date || !time || !customerEmail) {
      return NextResponse.json(
        { error: "Provider, date, time, and customer email are required" },
        { status: 400 }
      );
    }

    // Check if customer is logged in
    let finalCustomerId: string | null = null;
    if (customerId) {
      const customer = await prisma.user.findUnique({ where: { id: customerId } });
      if (customer) {
        finalCustomerId = customer.id;
      }
    } else {
      // Try to find customer by email
      const customer = await prisma.user.findUnique({ where: { email: customerEmail } });
      if (customer) {
        finalCustomerId = customer.id;
      }
    }

    // Verify provider exists
    const provider = await prisma.provider.findUnique({
      where: { id: providerId },
    });

    if (!provider || !provider.isActive) {
      return NextResponse.json(
        { error: "Provider not found or not available" },
        { status: 404 }
      );
    }

    // Check appointment limits for BASIC tier providers
    // Create a provider auth context to check subscription limits
    const providerAuthUser = {
      userId: provider.clerkId || "",
      role: "PROVIDER" as const,
      providerId: provider.id,
      subscriptionTier: provider.subscriptionTier,
      subscriptionStatus: provider.subscriptionStatus,
    };

    // Check appointment limits if provider is on BASIC tier
    if (provider.subscriptionTier === SubscriptionTier.BASIC || provider.subscriptionTier === SubscriptionTier.FREE) {
      const limitCheck = await checkAppointmentLimit(providerAuthUser, providerId);
      if (!limitCheck.allowed) {
        throw new PaymentRequiredError(
          `Appointment limit reached. This provider has used ${limitCheck.count}/${limitCheck.limit} appointments this month. Upgrade to PROFESSIONAL for unlimited appointments.`
        );
      }
    }

    // Check if time slot is available
    const bookedSlots = await prisma.appointment.findMany({
      where: {
        providerId,
        date: new Date(date),
        status: {
          in: ["CONFIRMED"],
        },
      },
      select: { time: true },
    });

    const bookedTimes = bookedSlots.map((slot) => slot.time);
    if (bookedTimes.includes(time)) {
      return NextResponse.json(
        { error: "This time slot is already booked. Please choose another time." },
        { status: 409 }
      );
    }

    const appointment = await prisma.appointment.create({
      data: {
        customerId: finalCustomerId,
        customerEmail,
        customerName,
        customerPhone,
        providerId,
        date: new Date(date),
        time,
        reason: reason || "General appointment",
        status: "CONFIRMED",
      },
      include: {
        customer: {
          select: {
            firstName: true,
            lastName: true,
            email: true,
          },
        },
        provider: { select: { name: true, imageUrl: true, businessName: true } },
      },
    });

    return NextResponse.json(transformAppointment(appointment), { status: 201 });
  } catch (error: any) {
    console.error("Error booking appointment:", error);
    const { status, body } = handleApiError(error);
    return NextResponse.json(body, { status });
  }
}

// PATCH /api/appointments - Update appointment status
export async function PATCH(request: NextRequest) {
  try {
    const user = await requireAuth();
    const body = await request.json();
    const { id, status } = body;

    if (!id || !status) {
      throw new ValidationError("Appointment ID and status are required");
    }

    // Verify user has permission (admin or owns the appointment)
    const hasPermission = await ownsAppointment(user, id);
    if (!hasPermission) {
      throw new ForbiddenError("You don't have permission to update this appointment");
    }

    const updatedAppointment = await prisma.appointment.update({
      where: { id },
      data: { status: status as AppointmentStatus },
    });

    return NextResponse.json(updatedAppointment);
  } catch (error) {
    console.error("Error updating appointment:", error);
    const { status, body } = handleApiError(error);
    return NextResponse.json(body, { status });
  }
}

