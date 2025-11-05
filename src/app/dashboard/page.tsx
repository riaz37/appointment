import { redirect } from "next/navigation";
import { getAuthenticatedUser } from "@/lib/auth/rbac";
import CustomerDashboard from "./CustomerDashboard";


async function DashboardPage() {
  const user = await getAuthenticatedUser();

  if (!user) {
    redirect("/");
  }

  // Redirect based on role
  if (user.role === "PROVIDER") {
    redirect("/provider");
  }

  if (user.role === "ADMIN") {
    redirect("/admin");
  }

  // Show customer dashboard
  return <CustomerDashboard />;
}

export default DashboardPage;
