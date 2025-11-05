import { redirect } from "next/navigation";
import { getAuthenticatedUser } from "@/lib/auth/rbac";
import AppointmentsPageClient from "./AppointmentsPageClient";

/**
 * Customer Appointment Booking Page
 * 
 * This page is for CUSTOMERS ONLY to book appointments with providers.
 * Providers are redirected to their dashboard.
 * 
 * Route: /appointments
 * Access: Customers only
 */
async function AppointmentsPage() {
  const user = await getAuthenticatedUser();

  // Redirect unauthenticated users
  if (!user) {
    redirect("/");
  }

  // Redirect providers to their dashboard (providers don't book appointments)
  if (user.role === "PROVIDER") {
    redirect("/provider");
  }

  // Redirect admins to admin dashboard
  if (user.role === "ADMIN") {
    redirect("/admin");
  }

  // Show customer booking page
  return <AppointmentsPageClient />;
}

export default AppointmentsPage;
