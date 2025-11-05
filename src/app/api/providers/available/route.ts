import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { handleApiError } from "@/lib/errors/api-errors";

// GET /api/providers/available - Get all available providers for booking
export async function GET() {
  try {
    const providers = await prisma.provider.findMany({
      where: { isActive: true },
      include: {
        _count: {
          select: { appointments: true },
        },
      },
      orderBy: { name: "asc" },
    });

    return NextResponse.json(
      providers.map((provider) => ({
        ...provider,
        appointmentCount: provider._count.appointments,
      }))
    );
  } catch (error) {
    console.error("Error fetching available providers:", error);
    const { status, body } = handleApiError(error);
    return NextResponse.json(body, { status });
  }
}

