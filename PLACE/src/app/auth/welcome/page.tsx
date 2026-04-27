"use client";
import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/hooks/useAuth";

export default function WelcomePage() {
  const { user } = useAuth();
  const router = useRouter();

  useEffect(() => {
    // Optionally, redirect to dashboard after a delay
    // setTimeout(() => router.replace("/dashboard"), 4000);
  }, [router]);

  return (
    <div className="flex min-h-screen items-center justify-center flex-col">
      <h1 className="text-3xl font-bold mb-4">Welcome, {user?.email || "New User"}!</h1>
      <p className="mb-6 text-lg text-gray-600">
        Your account has been created and confirmed.<br />
        You can now start using Creative Connect!
      </p>
      <button
        className="bg-purple-600 text-white px-6 py-2 rounded-lg font-semibold hover:bg-purple-700 transition"
        onClick={() => router.replace("/dashboard")}
      >
        Go to Dashboard
      </button>
    </div>
  );
} 