"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

interface Appointment {
  id: string;
  date: string;
  time: string;
  duration: number;
  status: string;
  notes?: string;
  reason?: string;
  customerName: string;
  customerEmail: string;
  providerName: string;
  providerImageUrl: string;
  businessName?: string;
}

interface BookAppointmentInput {
  providerId: string;
  date: string;
  time: string;
  reason?: string;
  customerEmail: string;
  customerName?: string;
  customerPhone?: string;
  customerId?: string;
}

interface AppointmentStats {
  totalAppointments: number;
  completedAppointments: number;
  confirmedAppointments?: number;
}

// Fetch all appointments
async function getAppointments(providerId?: string): Promise<Appointment[]> {
  const url = providerId ? `/api/appointments?providerId=${providerId}` : "/api/appointments";
  const response = await fetch(url);
  if (!response.ok) {
    throw new Error("Failed to fetch appointments");
  }
  return response.json();
}

// Fetch customer appointments
async function getCustomerAppointments(
  email?: string,
  userId?: string
): Promise<Appointment[]> {
  const params = new URLSearchParams();
  if (email) params.append("email", email);
  if (userId) params.append("userId", userId);

  const url = `/api/appointments?${params.toString()}`;
  const response = await fetch(url);
  if (!response.ok) {
    throw new Error("Failed to fetch appointments");
  }
  return response.json();
}

// Fetch booked time slots
async function getBookedTimeSlots(
  providerId: string,
  date: string
): Promise<string[]> {
  const response = await fetch(
    `/api/appointments/booked-slots?providerId=${providerId}&date=${date}`
  );
  if (!response.ok) {
    throw new Error("Failed to fetch booked time slots");
  }
  return response.json();
}

// Book appointment
async function bookAppointment(input: BookAppointmentInput): Promise<Appointment> {
  const response = await fetch("/api/appointments", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(input),
  });

  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.error || "Failed to book appointment");
  }

  return response.json();
}

// Get customer appointment stats
async function getCustomerAppointmentStats(userId?: string): Promise<AppointmentStats> {
  const url = userId
    ? `/api/appointments/stats?userId=${userId}`
    : "/api/appointments/stats";
  const response = await fetch(url);
  if (!response.ok) {
    return { totalAppointments: 0, completedAppointments: 0 };
  }
  return response.json();
}

// Get provider appointment stats
async function getProviderAppointmentStats(
  providerId: string
): Promise<AppointmentStats> {
  const response = await fetch(
    `/api/appointments/stats?providerId=${providerId}`
  );
  if (!response.ok) {
    return {
      totalAppointments: 0,
      completedAppointments: 0,
      confirmedAppointments: 0,
    };
  }
  return response.json();
}

// Update appointment status
async function updateAppointmentStatus(input: {
  id: string;
  status: string;
}): Promise<Appointment> {
  const response = await fetch("/api/appointments", {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(input),
  });

  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.error || "Failed to update appointment");
  }

  return response.json();
}

export function useGetAppointments(providerId?: string) {
  const result = useQuery({
    queryKey: ["getAppointments", providerId],
    queryFn: () => getAppointments(providerId),
  });

  return result;
}

export function useBookedTimeSlots(providerId: string, date: string) {
  return useQuery({
    queryKey: ["getBookedTimeSlots", providerId, date],
    queryFn: () => getBookedTimeSlots(providerId, date),
    enabled: !!providerId && !!date,
  });
}

export function useBookAppointment() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: bookAppointment,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["getCustomerAppointments"] });
      queryClient.invalidateQueries({ queryKey: ["getAppointments"] });
      queryClient.invalidateQueries({ queryKey: ["getBookedTimeSlots"] });
    },
    onError: (error) => console.error("Failed to book appointment:", error),
  });
}

export function useCustomerAppointments(email?: string, userId?: string) {
  const result = useQuery({
    queryKey: ["getCustomerAppointments", email, userId],
    queryFn: () => getCustomerAppointments(email, userId),
    enabled: !!email || !!userId,
  });

  return result;
}

export function useCustomerAppointmentStats(userId?: string) {
  return useQuery({
    queryKey: ["getCustomerAppointmentStats", userId],
    queryFn: () => getCustomerAppointmentStats(userId),
  });
}

export function useProviderAppointmentStats(providerId: string) {
  return useQuery({
    queryKey: ["getProviderAppointmentStats", providerId],
    queryFn: () => getProviderAppointmentStats(providerId),
    enabled: !!providerId,
  });
}

export function useUpdateAppointmentStatus() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: updateAppointmentStatus,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["getAppointments"] });
      queryClient.invalidateQueries({ queryKey: ["getCustomerAppointments"] });
      queryClient.invalidateQueries({ queryKey: ["getProviderAppointmentStats"] });
    },
    onError: (error) => console.error("Failed to update appointment:", error),
  });
}
