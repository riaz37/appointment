"use client";

import { useUser } from "@clerk/nextjs";
import { useEffect } from "react";

function UserSync() {
  const { isSignedIn, isLoaded } = useUser();

  useEffect(() => {
    const handleUserSync = async () => {
      if (isLoaded && isSignedIn) {
        try {
          await fetch("/api/users/sync", {
            method: "POST",
          });
        } catch (error) {
          console.log("Failed to sync user", error);
        }
      }
    };

    handleUserSync();
  }, [isLoaded, isSignedIn]);

  return null;
}

export default UserSync;
