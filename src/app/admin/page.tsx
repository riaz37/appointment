import { redirect } from "next/navigation";
import { requireAdmin } from "@/lib/auth/rbac";
import AdminDashboardClient from "./AdminDashboardClient";

async function AdminPage() {
  try {
    // Require admin role - will throw if not admin
    await requireAdmin();
    return <AdminDashboardClient />;
  } catch (error) {
    // Redirect to dashboard if not admin
    redirect("/dashboard");
  }
}

export default AdminPage;
