import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

// GET /api/appointments/booked-slots?providerId=xxx&date=yyyy-mm-dd
export async function GET(request: NextRequest) {
  try {
    const searchParams = request.nextUrl.searchParams;
    const providerId = searchParams.get("providerId");
    const date = searchParams.get("date");

    if (!providerId || !date) {
      return NextResponse.json(
        { error: "Provider ID and date are required" },
        { status: 400 }
      );
    }

    const appointments = await prisma.appointment.findMany({
      where: {
        providerId,
        date: new Date(date),
        status: {
          in: ["CONFIRMED"], // Only confirmed appointments block slots
        },
      },
      select: { time: true },
    });

    return NextResponse.json(appointments.map((appointment) => appointment.time));
  } catch (error) {
    console.error("Error fetching booked time slots:", error);
    return NextResponse.json(
      { error: "Failed to fetch booked time slots" },
      { status: 500 }
    );
  }
}

