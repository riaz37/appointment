import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/auth/rbac";
import { handleApiError, ValidationError } from "@/lib/errors/api-errors";

// POST /api/admin/set-admin - Set a user as admin (admin only)
export async function POST(request: NextRequest) {
  try {
    // Require admin to set other admins
    await requireAdmin();

    const body = await request.json();
    const { email, clerkId } = body;

    if (!email && !clerkId) {
      throw new ValidationError("Either email or clerkId is required");
    }

    // Find user by email or clerkId
    const user = await prisma.user.findFirst({
      where: {
        OR: [
          email ? { email } : {},
          clerkId ? { clerkId } : {},
        ].filter(condition => Object.keys(condition).length > 0),
      },
    });

    if (!user) {
      return NextResponse.json(
        { error: "User not found" },
        { status: 404 }
      );
    }

    // Update user role to ADMIN
    const updatedUser = await prisma.user.update({
      where: { id: user.id },
      data: { role: "ADMIN" },
    });

    return NextResponse.json({
      message: "User set as admin successfully",
      user: updatedUser,
    });
  } catch (error) {
    console.error("Error setting admin:", error);
    const { status, body } = handleApiError(error);
    return NextResponse.json(body, { status });
  }
}

