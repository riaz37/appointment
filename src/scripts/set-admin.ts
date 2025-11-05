/**
 * Script to set admin role for a user based on email or Clerk ID
 * Usage: npx tsx src/scripts/set-admin.ts <email>
 */

import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

async function setAdmin(email?: string, clerkId?: string) {
  try {
    // Get admin email from env if not provided
    const adminEmail = email || process.env.ADMIN_EMAIL;

    if (!adminEmail && !clerkId) {
      console.error("Error: Please provide email or clerkId, or set ADMIN_EMAIL in .env");
      process.exit(1);
    }

    // Find user
    const user = await prisma.user.findFirst({
      where: {
        OR: [
          adminEmail ? { email: adminEmail } : {},
          clerkId ? { clerkId } : {},
        ].filter(condition => Object.keys(condition).length > 0),
      },
    });

    if (!user) {
      console.error(`Error: User not found with ${adminEmail ? `email: ${adminEmail}` : `clerkId: ${clerkId}`}`);
      process.exit(1);
    }

    // Update to admin
    const updatedUser = await prisma.user.update({
      where: { id: user.id },
      data: { role: "ADMIN" },
    });

    console.log(`✅ Successfully set ${updatedUser.email} as ADMIN`);
    console.log(`   User ID: ${updatedUser.id}`);
    console.log(`   Clerk ID: ${updatedUser.clerkId}`);
    console.log(`   Role: ${updatedUser.role}`);
  } catch (error) {
    console.error("Error setting admin:", error);
    process.exit(1);
  } finally {
    await prisma.$disconnect();
  }
}

// Get command line arguments
const email = process.argv[2];
const clerkId = process.argv[3];

setAdmin(email, clerkId);

