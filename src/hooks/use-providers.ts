"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

interface Provider {
  id: string;
  name: string;
  email: string;
  phone: string;
  businessName?: string;
  serviceType: string;
  bio?: string;
  imageUrl: string;
  gender: string;
  isActive: boolean;
  subscriptionTier: string;
  appointmentCount: number;
}

interface CreateProviderInput {
  name: string;
  email: string;
  phone: string;
  businessName?: string;
  serviceType: string;
  gender: string;
  bio?: string;
  clerkId: string;
}

interface UpdateProviderInput {
  id: string;
  name?: string;
  email?: string;
  phone?: string;
  businessName?: string;
  serviceType?: string;
  bio?: string;
  isActive?: boolean;
  subscriptionTier?: string;
  subscriptionStatus?: string;
}

// Fetch providers
async function getProviders(): Promise<Provider[]> {
  const response = await fetch("/api/providers");
  if (!response.ok) {
    throw new Error("Failed to fetch providers");
  }
  return response.json();
}

// Fetch available providers
async function getAvailableProviders(): Promise<Provider[]> {
  const response = await fetch("/api/providers/available");
  if (!response.ok) {
    throw new Error("Failed to fetch available providers");
  }
  return response.json();
}

// Create provider
async function createProvider(input: CreateProviderInput): Promise<Provider> {
  const response = await fetch("/api/providers", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(input),
  });

  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.error || "Failed to create provider");
  }

  return response.json();
}

// Update provider
async function updateProvider(input: UpdateProviderInput): Promise<Provider> {
  const response = await fetch("/api/providers", {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(input),
  });

  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.error || "Failed to update provider");
  }

  return response.json();
}

export function useGetProviders() {
  const result = useQuery({
    queryKey: ["getProviders"],
    queryFn: getProviders,
  });

  return result;
}

export function useCreateProvider() {
  const queryClient = useQueryClient();

  const result = useMutation({
    mutationFn: createProvider,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["getProviders"] });
      queryClient.invalidateQueries({ queryKey: ["getAvailableProviders"] });
    },
    onError: (error) => console.log("Error while creating a provider", error),
  });

  return result;
}

export function useUpdateProvider() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: updateProvider,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["getProviders"] });
      queryClient.invalidateQueries({ queryKey: ["getAvailableProviders"] });
    },
    onError: (error) => console.error("Failed to update provider:", error),
  });
}

// Get available providers for appointments
export function useAvailableProviders() {
  const result = useQuery({
    queryKey: ["getAvailableProviders"],
    queryFn: getAvailableProviders,
  });

  return result;
}
