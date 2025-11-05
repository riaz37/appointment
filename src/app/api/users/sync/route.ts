import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAuth } from "@/lib/auth/rbac";
import { handleApiError } from "@/lib/errors/api-errors";

// POST /api/users/sync - Sync Clerk user to database
export async function POST() {
  try {
    const authUser = await requireAuth();

    // Get Clerk user details
    const { currentUser } = await import("@clerk/nextjs/server");
    const clerkUser = await currentUser();
    
    if (!clerkUser) {
      return NextResponse.json({ error: "Clerk user not found" }, { status: 404 });
    }

    const existingUser = await prisma.user.findUnique({
      where: { clerkId: authUser.userId },
    });

    if (existingUser) {
      // Check if admin email changed and update role accordingly
      const adminEmail = process.env.ADMIN_EMAIL;
      const userEmail = clerkUser.emailAddresses[0]?.emailAddress || "";
      const shouldBeAdmin = adminEmail && userEmail === adminEmail;

      if (shouldBeAdmin && existingUser.role !== "ADMIN") {
        // Update to admin if email matches ADMIN_EMAIL
        const updatedUser = await prisma.user.update({
          where: { id: existingUser.id },
          data: { role: "ADMIN" },
        });
        return NextResponse.json(updatedUser);
      }

      return NextResponse.json(existingUser);
    }

    // Check if this email should be admin (from env)
    const adminEmail = process.env.ADMIN_EMAIL;
    const userEmail = clerkUser.emailAddresses[0]?.emailAddress || "";
    const shouldBeAdmin = adminEmail && userEmail === adminEmail;

    const dbUser = await prisma.user.create({
      data: {
        clerkId: authUser.userId,
        firstName: clerkUser.firstName || "",
        lastName: clerkUser.lastName || "",
        email: userEmail,
        phone: clerkUser.phoneNumbers[0]?.phoneNumber || "",
        role: shouldBeAdmin ? "ADMIN" : "CUSTOMER",
      },
    });

    return NextResponse.json(dbUser, { status: 201 });
  } catch (error: any) {
    console.error("Error in sync user:", error);

    if (error?.code === "P2002") {
      // User already exists, fetch and return
      const { currentUser } = await import("@clerk/nextjs/server");
      const clerkUser = await currentUser();
      if (clerkUser) {
        const existingUser = await prisma.user.findUnique({
          where: { clerkId: clerkUser.id },
        });
        if (existingUser) {
          return NextResponse.json(existingUser);
        }
      }
    }

    const { status, body } = handleApiError(error);
    return NextResponse.json(body, { status });
  }
}

