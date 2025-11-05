"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { useUser } from "@clerk/nextjs";
import Navbar from "@/components/Navbar";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";
import { ClockIcon } from "lucide-react";
import { SubscriptionTier } from "@prisma/client";

const DAYS_OF_WEEK = [
  { value: 0, label: "Sunday" },
  { value: 1, label: "Monday" },
  { value: 2, label: "Tuesday" },
  { value: 3, label: "Wednesday" },
  { value: 4, label: "Thursday" },
  { value: 5, label: "Friday" },
  { value: 6, label: "Saturday" },
];

interface AvailabilitySlot {
  id?: string;
  dayOfWeek: number;
  startTime: string;
  endTime: string;
  isAvailable: boolean;
}

export default function AvailabilityPage() {
  const router = useRouter();
  const { user } = useUser();
  const [slots, setSlots] = useState<AvailabilitySlot[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [provider, setProvider] = useState<any>(null);

  useEffect(() => {
    if (user) {
      fetchProviderAndAvailability();
    }
  }, [user]);

  const fetchProviderAndAvailability = async () => {
    try {
      // Get provider
      const providerResponse = await fetch(`/api/providers?clerkId=${user?.id}`);
      if (!providerResponse.ok) {
        router.push("/provider/onboarding");
        return;
      }

      const providerData = await providerResponse.json();
      if (!providerData) {
        router.push("/provider/onboarding");
        return;
      }

      setProvider(providerData);

      // Check subscription tier
      if (providerData.subscriptionTier === SubscriptionTier.FREE) {
        toast.error("BASIC subscription or higher required to manage availability");
        router.push("/provider/subscription");
        return;
      }

      // Fetch existing availability
      const availabilityResponse = await fetch(`/api/providers/${providerData.id}/availability`);
      if (availabilityResponse.ok) {
        const data = await availabilityResponse.json();
        setSlots(data);
      } else {
        // Initialize with default slots
        const defaultSlots = DAYS_OF_WEEK.map((day) => ({
          dayOfWeek: day.value,
          startTime: "09:00",
          endTime: "17:00",
          isAvailable: day.value !== 0 && day.value !== 6, // Available Mon-Fri by default
        }));
        setSlots(defaultSlots);
      }
    } catch (error) {
      console.error("Error fetching availability:", error);
      toast.error("Failed to load availability");
    } finally {
      setLoading(false);
    }
  };

  const handleSlotChange = (index: number, field: keyof AvailabilitySlot, value: any) => {
    const updatedSlots = [...slots];
    updatedSlots[index] = { ...updatedSlots[index], [field]: value };
    setSlots(updatedSlots);
  };

  const handleSave = async () => {
    if (!provider?.id) {
      toast.error("Provider not found");
      return;
    }

    setSaving(true);
    try {
      const response = await fetch(`/api/providers/${provider.id}/availability`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ slots }),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || "Failed to save availability");
      }

      toast.success("Availability updated successfully!");
    } catch (error: any) {
      toast.error(error.message || "Failed to save availability");
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-background">
        <Navbar />
        <div className="max-w-4xl mx-auto px-6 py-8 pt-24">
          <p className="text-muted-foreground">Loading...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      <Navbar />

      <div className="max-w-4xl mx-auto px-6 py-8 pt-24">
        <div className="mb-8">
          <h1 className="text-3xl font-bold mb-2">Manage Availability</h1>
          <p className="text-muted-foreground">Set your working hours for each day of the week</p>
          {provider?.subscriptionTier === SubscriptionTier.BASIC && (
            <p className="text-sm text-yellow-600 mt-2">
              ⚠️ You're on BASIC plan. Upgrade to PROFESSIONAL for unlimited appointments.
            </p>
          )}
        </div>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <ClockIcon className="h-5 w-5" />
              Weekly Schedule
            </CardTitle>
            <CardDescription>
              Set your available hours. Customers can only book appointments during these times.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {DAYS_OF_WEEK.map((day) => {
              const slotIndex = slots.findIndex((s) => s.dayOfWeek === day.value);
              const slot =
                slotIndex >= 0
                  ? slots[slotIndex]
                  : {
                      dayOfWeek: day.value,
                      startTime: "09:00",
                      endTime: "17:00",
                      isAvailable: false,
                    };

              return (
                <div
                  key={day.value}
                  className="flex items-center gap-4 p-4 border rounded-lg"
                >
                  <div className="w-24">
                    <Label className="font-medium">{day.label}</Label>
                  </div>

                  <div className="flex items-center gap-2">
                    <input
                      type="checkbox"
                      checked={slot.isAvailable}
                      onChange={(e) => {
                        if (slotIndex >= 0) {
                          handleSlotChange(slotIndex, "isAvailable", e.target.checked);
                        } else {
                          setSlots([
                            ...slots,
                            {
                              dayOfWeek: day.value,
                              startTime: slot.startTime,
                              endTime: slot.endTime,
                              isAvailable: e.target.checked,
                            },
                          ]);
                        }
                      }}
                      className="w-4 h-4"
                    />
                    <Label className="text-sm text-muted-foreground">Available</Label>
                  </div>

                  {slot.isAvailable && (
                    <>
                      <div className="flex items-center gap-2">
                        <Label className="text-sm">From</Label>
                        <Input
                          type="time"
                          value={slot.startTime}
                          onChange={(e) => {
                            const idx = slots.findIndex((s) => s.dayOfWeek === day.value);
                            if (idx >= 0) {
                              handleSlotChange(idx, "startTime", e.target.value);
                            } else {
                              setSlots([
                                ...slots,
                                {
                                  dayOfWeek: day.value,
                                  startTime: e.target.value,
                                  endTime: slot.endTime,
                                  isAvailable: true,
                                },
                              ]);
                            }
                          }}
                          className="w-32"
                        />
                      </div>
                      <div className="flex items-center gap-2">
                        <Label className="text-sm">To</Label>
                        <Input
                          type="time"
                          value={slot.endTime}
                          onChange={(e) => {
                            const idx = slots.findIndex((s) => s.dayOfWeek === day.value);
                            if (idx >= 0) {
                              handleSlotChange(idx, "endTime", e.target.value);
                            } else {
                              setSlots([
                                ...slots,
                                {
                                  dayOfWeek: day.value,
                                  startTime: slot.startTime,
                                  endTime: e.target.value,
                                  isAvailable: true,
                                },
                              ]);
                            }
                          }}
                          className="w-32"
                        />
                      </div>
                    </>
                  )}
                </div>
              );
            })}

            <div className="flex gap-4 pt-4">
              <Button onClick={handleSave} disabled={saving}>
                {saving ? "Saving..." : "Save Availability"}
              </Button>
              <Button variant="outline" onClick={() => router.back()}>
                Cancel
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
