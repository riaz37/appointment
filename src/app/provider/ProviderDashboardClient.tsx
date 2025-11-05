"use client";

import Navbar from "@/components/Navbar";
import { useProviderAppointmentStats, useGetAppointments } from "@/hooks/use-appointment";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { CalendarIcon, ClockIcon, UsersIcon, TrendingUpIcon } from "lucide-react";
import { format } from "date-fns";
import { Provider, SubscriptionTier } from "@prisma/client";
import Link from "next/link";
import { Button } from "@/components/ui/button";

interface ProviderDashboardClientProps {
  provider: Provider;
}

export default function ProviderDashboardClient({ provider }: ProviderDashboardClientProps) {
  const { data: stats = { totalAppointments: 0, completedAppointments: 0, confirmedAppointments: 0 } } =
    useProviderAppointmentStats(provider.id);

  const { data: appointments = [] } = useGetAppointments(provider.id);

  // Get upcoming appointments
  const upcomingAppointments = appointments
    .filter((apt) => {
      const aptDate = new Date(apt.date);
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      aptDate.setHours(0, 0, 0, 0);
      return aptDate >= today && apt.status === "CONFIRMED";
    })
    .slice(0, 5);

  return (
    <div className="min-h-screen bg-background">
      <Navbar />

      <div className="max-w-7xl mx-auto px-6 py-8 pt-24">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-3xl font-bold mb-2">Provider Dashboard</h1>
          <p className="text-muted-foreground">
            Welcome back, {provider.name} {provider.businessName && `(${provider.businessName})`}
          </p>
        </div>

        {/* Stats Grid */}
        <div className="grid md:grid-cols-3 gap-6 mb-8">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Total Appointments</CardTitle>
              <CalendarIcon className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{stats.totalAppointments}</div>
              <p className="text-xs text-muted-foreground">All time</p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Confirmed</CardTitle>
              <ClockIcon className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{stats.confirmedAppointments}</div>
              <p className="text-xs text-muted-foreground">Upcoming</p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Completed</CardTitle>
              <TrendingUpIcon className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{stats.completedAppointments}</div>
              <p className="text-xs text-muted-foreground">Finished</p>
            </CardContent>
          </Card>
        </div>

        {/* Quick Actions */}
        <div className="grid md:grid-cols-2 gap-6 mb-8">
          <Card>
            <CardHeader>
              <CardTitle>Quick Actions</CardTitle>
              <CardDescription>Manage your provider account</CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              <Link href="/provider/availability">
                <Button variant="outline" className="w-full justify-start">
                  <ClockIcon className="mr-2 h-4 w-4" />
                  Manage Availability
                </Button>
              </Link>
              <Link href="/provider/appointments">
                <Button variant="outline" className="w-full justify-start">
                  <CalendarIcon className="mr-2 h-4 w-4" />
                  Manage Appointments
                </Button>
              </Link>
              <Link href="/provider/subscription">
                <Button variant="outline" className="w-full justify-start">
                  <TrendingUpIcon className="mr-2 h-4 w-4" />
                  Subscription
                </Button>
              </Link>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Subscription</CardTitle>
              <CardDescription>Current plan: {provider.subscriptionTier}</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-2">
                <div className="flex justify-between">
                  <span className="text-sm text-muted-foreground">Status:</span>
                  <span className="text-sm font-medium">
                    {provider.subscriptionStatus || "Active"}
                  </span>
                </div>
                {provider.subscriptionTier === SubscriptionTier.FREE && (
                  <Link href="/provider/subscription">
                    <Button className="w-full mt-4">Upgrade Plan</Button>
                  </Link>
                )}
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Upcoming Appointments */}
        <Card>
          <CardHeader>
            <CardTitle>Upcoming Appointments</CardTitle>
            <CardDescription>Your next {upcomingAppointments.length} appointments</CardDescription>
          </CardHeader>
          <CardContent>
            {upcomingAppointments.length === 0 ? (
              <p className="text-muted-foreground text-center py-8">
                No upcoming appointments scheduled.
              </p>
            ) : (
              <div className="space-y-4">
                {upcomingAppointments.map((appointment) => (
                  <div
                    key={appointment.id}
                    className="flex items-center justify-between p-4 border rounded-lg"
                  >
                    <div className="flex items-center gap-4">
                      <div className="w-12 h-12 bg-primary/10 rounded-full flex items-center justify-center">
                        <UsersIcon className="h-6 w-6 text-primary" />
                      </div>
                      <div>
                        <p className="font-medium">{appointment.customerName || "Guest"}</p>
                        <p className="text-sm text-muted-foreground">
                          {appointment.customerEmail}
                        </p>
                        <p className="text-sm text-muted-foreground">
                          {appointment.reason || "General appointment"}
                        </p>
                      </div>
                    </div>
                    <div className="text-right">
                      <p className="font-medium">
                        {format(new Date(appointment.date), "MMM d, yyyy")}
                      </p>
                      <p className="text-sm text-muted-foreground">{appointment.time}</p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

