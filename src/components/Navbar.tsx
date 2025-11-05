"use client";

import { UserButton, useUser } from "@clerk/nextjs";
import { CalendarIcon, HomeIcon, MicIcon, BriefcaseIcon } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";

function Navbar() {
  const { user } = useUser();
  const pathname = usePathname();
  const [isProvider, setIsProvider] = useState(false);
  const [isAdmin, setIsAdmin] = useState(false);

  useEffect(() => {
    if (user) {
      checkUserRole();
    }
  }, [user]);

  const checkUserRole = async () => {
    try {
      // Check if provider
      const providerResponse = await fetch(`/api/providers?clerkId=${user?.id}`);
      if (providerResponse.ok) {
        const provider = await providerResponse.json();
        setIsProvider(!!provider);
      }
      
      // Check if admin (via user sync endpoint or direct check)
      // Note: This is a client-side check - server-side checks are more reliable
      const userResponse = await fetch(`/api/users/sync`, { method: "POST" });
      if (userResponse.ok) {
        const userData = await userResponse.json();
        setIsAdmin(userData?.role === "ADMIN");
      }
    } catch (error) {
      // Not a provider or admin
      setIsProvider(false);
      setIsAdmin(false);
    }
  };

  return (
    <nav className="fixed top-0 left-0 right-0 z-50 px-6 py-2 border-b border-border/50 bg-background/80 backdrop-blur-md h-16">
      <div className="max-w-7xl mx-auto flex justify-between items-center h-full">
        {/* LOGO */}
        <div className="flex items-center gap-8">
              <Link 
                href={
                  isProvider ? "/provider" : 
                  isAdmin ? "/admin" : 
                  "/dashboard"
                } 
                className="flex items-center gap-2"
              >
                <Image src="/logo.png" alt="AppointMe Logo" width={32} height={32} className="w-11" />
              </Link>

              <div className="flex items-center gap-6">
                {/* CUSTOMER NAVIGATION */}
                {!isProvider && !isAdmin && (
                  <>
                    <Link
                      href="/dashboard"
                      className={`flex items-center gap-2 transition-colors ${
                        pathname === "/dashboard"
                          ? "text-foreground hover:text-primary font-medium"
                          : "text-muted-foreground hover:text-foreground"
                      }`}
                    >
                      <HomeIcon className="w-4 h-4" />
                      <span className="hidden md:inline">Dashboard</span>
                    </Link>

                    <Link
                      href="/appointments"
                      className={`flex items-center gap-2 transition-colors hover:text-foreground ${
                        pathname === "/appointments" ? "text-foreground" : "text-muted-foreground"
                      }`}
                    >
                      <CalendarIcon className="w-4 h-4" />
                      <span className="hidden md:inline">Book Appointment</span>
                    </Link>

                    <Link
                      href="/voice"
                      className={`flex items-center gap-2 transition-colors hover:text-foreground ${
                        pathname === "/voice" ? "text-foreground" : "text-muted-foreground"
                      }`}
                    >
                      <MicIcon className="w-4 h-4" />
                      <span className="hidden md:inline">Voice</span>
                    </Link>

                    <Link
                      href="/provider/onboarding"
                      className={`flex items-center gap-2 transition-colors hover:text-foreground ${
                        pathname === "/provider/onboarding" ? "text-foreground" : "text-muted-foreground"
                      }`}
                    >
                      <BriefcaseIcon className="w-4 h-4" />
                      <span className="hidden md:inline">Become a Provider</span>
                    </Link>
                  </>
                )}

                {/* PROVIDER NAVIGATION */}
                {isProvider && (
                  <>
                    <Link
                      href="/provider"
                      className={`flex items-center gap-2 transition-colors ${
                        pathname?.startsWith("/provider")
                          ? "text-foreground hover:text-primary font-medium"
                          : "text-muted-foreground hover:text-foreground"
                      }`}
                    >
                      <HomeIcon className="w-4 h-4" />
                      <span className="hidden md:inline">Dashboard</span>
                    </Link>

                    <Link
                      href="/provider/appointments"
                      className={`flex items-center gap-2 transition-colors hover:text-foreground ${
                        pathname === "/provider/appointments" ? "text-foreground" : "text-muted-foreground"
                      }`}
                    >
                      <CalendarIcon className="w-4 h-4" />
                      <span className="hidden md:inline">Appointments</span>
                    </Link>

                    <Link
                      href="/provider/availability"
                      className={`flex items-center gap-2 transition-colors hover:text-foreground ${
                        pathname === "/provider/availability" ? "text-foreground" : "text-muted-foreground"
                      }`}
                    >
                      <BriefcaseIcon className="w-4 h-4" />
                      <span className="hidden md:inline">Availability</span>
                    </Link>
                  </>
                )}

                {/* ADMIN NAVIGATION */}
                {isAdmin && (
                  <Link
                    href="/admin"
                    className={`flex items-center gap-2 transition-colors ${
                      pathname?.startsWith("/admin")
                        ? "text-foreground hover:text-primary font-medium"
                        : "text-muted-foreground hover:text-foreground"
                    }`}
                  >
                    <HomeIcon className="w-4 h-4" />
                    <span className="hidden md:inline">Dashboard</span>
                  </Link>
                )}
          </div>
        </div>

        {/* RIGHT SECTION */}
        <div className="flex items-center gap-4">
          <div className="flex items-center gap-3">
            <div className="hidden lg:flex flex-col items-end">
              <span className="text-sm font-medium text-foreground">
                {user?.firstName} {user?.lastName}
              </span>
              <span className="text-xs text-muted-foreground">
                {user?.emailAddresses?.[0]?.emailAddress}
              </span>
            </div>

            <UserButton />
          </div>
        </div>
      </div>
    </nav>
  );
}
export default Navbar;
