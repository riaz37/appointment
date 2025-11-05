import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getAvailableTimeSlots } from "@/lib/utils";

// VAPI tool call format handler
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    
    // Check if this is a VAPI tool call format
    if (body.message?.type === "tool-calls" && body.message?.toolCallList) {
      // Handle VAPI tool call format
      const toolCalls = body.message.toolCallList;
      const results = [];

      for (const toolCall of toolCalls) {
        const toolCallId = toolCall.id;
        const functionName = toolCall.function?.name;
        const args = toolCall.function?.arguments || {};
        
        // Support both singular and plural function names for backward compatibility
        if (functionName === "book_appointment") {
          // Extract clerkId from multiple possible sources:
          // 1. Direct argument from tool call
          // 2. Call variables (if set in VAPI)
          // 3. Request headers (for web calls)
          const clerkId = args.clerkId ||
                         body.call?.variables?.clerkId ||
                         body.assistant?.variables?.clerkId ||
                         request.headers.get("x-clerk-id") ||
                         request.headers.get("x-user-id");

          const result = await handleBooking({
            providerId: args.providerId || args.doctorId, // Support both for backward compatibility
            providerName: args.providerName || args.doctorName,
            date: args.date,
            time: args.time,
            appointmentType: args.appointmentType,
            reason: args.reason,
            customerEmail: args.customerEmail,
            customerName: args.customerName,
            clerkId,
          }, request);

          results.push({
            toolCallId,
            result: result,
          });
        } else if (functionName === "get_available_doctors" || functionName === "get_available_providers") {
          // Handle getting available providers (support both function names)
          const providers = await prisma.provider.findMany({
            where: { isActive: true },
            select: { name: true, businessName: true, serviceType: true },
          });
          const providerList = providers.map((p) => 
            `${p.name}${p.businessName ? ` (${p.businessName})` : ""} - ${p.serviceType}`
          ).join(", ");
          results.push({
            toolCallId,
            result: `Available service providers: ${providerList}. Which provider would you like to book with?`,
          });
        } else if (functionName === "get_available_times") {
          // Handle getting available appointment times for a provider and date
          const result = await handleGetAvailableTimes({
            providerId: args.providerId || args.doctorId,
            providerName: args.providerName || args.doctorName,
            date: args.date,
          });
          results.push({
            toolCallId,
            result: result,
          });
        }
      }

      return NextResponse.json({ results });
    }

    return NextResponse.json(
      { error: "Invalid request format" },
      { status: 400 }
    );
  } catch (error: any) {
    console.error("Error in VAPI book appointment:", error);
    return NextResponse.json(
      {
        error: error.message || "Failed to book appointment",
      },
      { status: 500 }
    );
  }
}

// Helper function to handle booking logic - returns string for VAPI
async function handleBooking(
  {
    providerId,
    providerName,
    date,
    time,
    appointmentType,
    reason,
    customerEmail,
    customerName,
    clerkId,
  }: {
    providerId?: string;
    providerName?: string;
    date?: string;
    time?: string;
    appointmentType?: string;
    reason?: string;
    customerEmail?: string;
    customerName?: string;
    clerkId?: string;
  },
  request: NextRequest
): Promise<string> {
  try {
    // Validate required fields
    if (!date || !time) {
      return "I need both a date and time to book your appointment. Could you please provide both?";
    }

    // Get customer email (required for booking)
    let finalCustomerEmail = customerEmail;
    let finalCustomerName = customerName;
    let customerId: string | null = null;

    // If clerkId is provided, try to find the user
    if (clerkId && !clerkId.includes(" ")) {
      const user = await prisma.user.findUnique({
        where: { clerkId },
      });
      if (user) {
        customerId = user.id;
        if (!finalCustomerEmail) finalCustomerEmail = user.email;
        if (!finalCustomerName) finalCustomerName = `${user.firstName || ""} ${user.lastName || ""}`.trim();
      }
    }

    // Customer email is required for notifications
    if (!finalCustomerEmail) {
      return "I need your email address to book an appointment and send you a confirmation. Could you please provide your email?";
    }

    // Resolve provider ID if only provider name is provided
    let resolvedProviderId = providerId;
    if (!providerId && providerName) {
      const providers = await prisma.provider.findMany({
        where: { isActive: true },
        select: { id: true, name: true, businessName: true, serviceType: true },
      });
      const provider = providers.find(
        (p) => p.name.toLowerCase() === providerName.toLowerCase() ||
               (p.businessName && p.businessName.toLowerCase() === providerName.toLowerCase())
      );
      if (!provider) {
        const providerList = providers.map((p) => 
          `${p.name}${p.businessName ? ` (${p.businessName})` : ""} - ${p.serviceType}`
        ).join(", ");
        return `I couldn't find a provider named "${providerName}". Available providers are: ${providerList}. Which provider would you like to book with?`;
      }
      resolvedProviderId = provider.id;
    }

    if (!resolvedProviderId) {
      // Return available providers if no provider specified
      const providers = await prisma.provider.findMany({
        where: { isActive: true },
        select: { name: true, businessName: true, serviceType: true },
      });
      const providerList = providers.map((p) => 
        `${p.name}${p.businessName ? ` (${p.businessName})` : ""} - ${p.serviceType}`
      ).join(", ");
      return `Which service provider would you like to book with? Available providers are: ${providerList}`;
    }

    // Validate date format (should be YYYY-MM-DD)
    const appointmentDate = new Date(date);
    if (isNaN(appointmentDate.getTime())) {
      return "Invalid date format. Please provide the date in YYYY-MM-DD format, for example 2025-01-15.";
    }

    // Check if date is in the past (likely a year issue)
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    appointmentDate.setHours(0, 0, 0, 0);
    
    // If the date is clearly in the past (e.g., 2023 or earlier), suggest updating the year
    if (appointmentDate.getFullYear() < 2025) {
      // Extract month and day from the original date
      const monthDay = date.split("-").slice(1).join("-");
      const suggestedDate = `2025-${monthDay}`;
      return `That date appears to be in the past (${date}). The current year is 2025. Would you like to book for ${suggestedDate} instead? Or please provide a date in 2025 or later.`;
    }

    // Check if the date is in the future (at least tomorrow)
    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);
    tomorrow.setHours(0, 0, 0, 0);
    if (appointmentDate < tomorrow) {
      const next5Days = getNext5Days().map(d => new Date(d).toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric" })).join(", ");
      return `Appointments must be booked at least one day in advance. Available dates are: ${next5Days}. Which date would you prefer?`;
    }

    // Validate time slot
    const availableTimeSlots = getAvailableTimeSlots();
    if (!availableTimeSlots.includes(time)) {
      const timeList = availableTimeSlots.join(", ");
      return `Invalid time slot. Available times are: ${timeList}. Which time would you prefer?`;
    }

    // Check if the time slot is already booked
    const bookedAppointments = await prisma.appointment.findMany({
      where: {
        providerId: resolvedProviderId,
        date: new Date(date),
        status: { in: ["CONFIRMED"] },
      },
      select: { time: true },
    });
    const bookedSlots = bookedAppointments.map((a) => a.time);
    
    if (bookedSlots.includes(time)) {
      const availableTimes = availableTimeSlots.filter((t) => !bookedSlots.includes(t));
      const timeList = availableTimes.length > 0 ? availableTimes.join(", ") : "none available";
      return `I'm sorry, but the time slot ${time} is already booked for this provider on ${new Date(date).toLocaleDateString()}. Available times on that date are: ${timeList}. Would you like to choose a different time?`;
    }

    // Get provider info for confirmation
    const provider = await prisma.provider.findUnique({
      where: { id: resolvedProviderId },
      select: { name: true, businessName: true },
    });

    if (!provider) {
      return "Provider not found. Please try selecting a provider again.";
    }

    // Book the appointment directly
    const appointment = await prisma.appointment.create({
      data: {
        customerId: customerId || null,
        customerEmail: finalCustomerEmail,
        customerName: finalCustomerName,
        providerId: resolvedProviderId,
        date: new Date(date),
        time,
        reason: reason || appointmentType || "General appointment",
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

    // Transform appointment for response
    const bookedAppointment = {
      id: appointment.id,
      date: appointment.date.toISOString().split("T")[0],
      time: appointment.time,
      customerEmail: appointment.customer?.email || appointment.customerEmail,
      customerName: appointment.customer
        ? `${appointment.customer.firstName || ""} ${appointment.customer.lastName || ""}`.trim()
        : appointment.customerName || "Guest",
      providerName: appointment.provider.name,
      providerImageUrl: appointment.provider.imageUrl || "",
      businessName: appointment.provider.businessName || appointment.provider.name,
    };

    // Send confirmation email
    try {
      await fetch(`${request.nextUrl.origin}/api/send-appointment-email`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          userEmail: bookedAppointment.customerEmail,
          providerName: bookedAppointment.providerName,
          businessName: bookedAppointment.businessName || bookedAppointment.providerName,
          appointmentDate: appointmentDate.toLocaleDateString("en-US", {
            weekday: "long",
            year: "numeric",
            month: "long",
            day: "numeric",
          }),
          appointmentTime: time,
          appointmentType: reason || appointmentType || "General appointment",
          duration: "30 min", // Default duration
          price: "Contact provider for pricing", // Pricing varies by provider
        }),
      });
    } catch (emailError) {
      console.error("Failed to send confirmation email:", emailError);
      // Don't fail the booking if email fails
    }

    const formattedDate = appointmentDate.toLocaleDateString("en-US", {
      weekday: "long",
      month: "long",
      day: "numeric",
      year: "numeric",
    });
    const formattedTime = new Date(`2000-01-01T${time}`).toLocaleTimeString("en-US", {
      hour: "numeric",
      minute: "2-digit",
      hour12: true,
    });

    const providerDisplayName = bookedAppointment.businessName || bookedAppointment.providerName;

    return `Great! I've successfully booked your appointment with ${providerDisplayName} on ${formattedDate} at ${formattedTime} for ${reason || appointmentType || "General appointment"}. You'll receive a confirmation email shortly with all the details. Is there anything else I can help you with?`;
  } catch (error: any) {
    console.error("Error in handleBooking:", error);
    return `I encountered an error while booking your appointment: ${error.message}. Please try again or contact support if the issue persists.`;
  }
}

// Helper function to get available appointment times
async function handleGetAvailableTimes({
  providerId,
  providerName,
  date,
}: {
  providerId?: string;
  providerName?: string;
  date?: string;
}): Promise<string> {
  try {
    // Validate date is provided
    if (!date) {
      return "I need a date to check available appointment times. Please provide a date in YYYY-MM-DD format.";
    }

    // Validate date format
    const appointmentDate = new Date(date);
    if (isNaN(appointmentDate.getTime())) {
      return "Invalid date format. Please provide the date in YYYY-MM-DD format, for example 2025-01-15.";
    }

    // Resolve provider ID if only provider name is provided
    let resolvedProviderId = providerId;
    if (!providerId && providerName) {
      const providers = await prisma.provider.findMany({
        where: { isActive: true },
        select: { id: true, name: true, businessName: true, serviceType: true },
      });
      const provider = providers.find(
        (p) => p.name.toLowerCase() === providerName.toLowerCase() ||
               (p.businessName && p.businessName.toLowerCase() === providerName.toLowerCase())
      );
      if (!provider) {
        const providerList = providers.map((p) => 
          `${p.name}${p.businessName ? ` (${p.businessName})` : ""} - ${p.serviceType}`
        ).join(", ");
        return `I couldn't find a provider named "${providerName}". Available providers are: ${providerList}.`;
      }
      resolvedProviderId = provider.id;
    }

    if (!resolvedProviderId) {
      const providers = await prisma.provider.findMany({
        where: { isActive: true },
        select: { name: true, businessName: true, serviceType: true },
      });
      const providerList = providers.map((p) => 
        `${p.name}${p.businessName ? ` (${p.businessName})` : ""} - ${p.serviceType}`
      ).join(", ");
      return `Please specify which provider you'd like to check availability for. Available providers are: ${providerList}`;
    }

    // Get all available time slots and booked time slots
    const allTimeSlots = getAvailableTimeSlots();
    const bookedAppointments = await prisma.appointment.findMany({
      where: {
        providerId: resolvedProviderId,
        date: new Date(date),
        status: { in: ["CONFIRMED"] },
      },
      select: { time: true },
    });
    const bookedSlots = bookedAppointments.map((a) => a.time);

    // Filter out booked slots
    const availableSlots = allTimeSlots.filter((slot) => !bookedSlots.includes(slot));

    if (availableSlots.length === 0) {
      return `Unfortunately, there are no available appointment times for ${new Date(date).toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric" })}. Would you like to check a different date?`;
    }

    // Format times for display (e.g., "9:00 AM", "2:30 PM")
    const formattedTimes = availableSlots.map((time) => {
      const timeDate = new Date(`2000-01-01T${time}`);
      return timeDate.toLocaleTimeString("en-US", {
        hour: "numeric",
        minute: "2-digit",
        hour12: true,
      });
    });

    const formattedDate = appointmentDate.toLocaleDateString("en-US", {
      weekday: "long",
      month: "long",
      day: "numeric",
    });

    return `Available appointment times on ${formattedDate} are: ${formattedTimes.join(", ")}. Which time would you prefer?`;
  } catch (error: any) {
    console.error("Error in handleGetAvailableTimes:", error);
    return `I encountered an error while checking available times: ${error.message}. Please try again.`;
  }
}

// Helper function for available dates
function getNext5Days(): string[] {
  const dates = [];
  const tomorrow = new Date();
  tomorrow.setDate(tomorrow.getDate() + 1);

  for (let i = 0; i < 5; i++) {
    const date = new Date(tomorrow);
    date.setDate(date.getDate() + i);
    dates.push(date.toISOString().split("T")[0]);
  }

  return dates;
}
