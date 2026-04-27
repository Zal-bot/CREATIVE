"use client";
import React, { useState } from 'react';
import { useAuth } from '@/hooks/useAuth';
import { SparklesCore } from '@/components/ui/SparklesCore';

export default function LoginPage() {
  const { signIn } = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    setSuccess(false);
    const { error } = await signIn(email, password);
    setLoading(false);
    if (error) {
      setError((error as any).message || 'Login failed');
    } else {
      setSuccess(true);
    }
  };

  return (
    <div className="relative flex min-h-screen items-center justify-center bg-black">
      <div className="absolute inset-0 w-full h-full z-0">
        <SparklesCore
          id="tsparticles-login"
          background="transparent"
          minSize={0.6}
          maxSize={1.4}
          particleDensity={100}
          className="w-full h-full"
          particleColor="#A020F0"
        />
      </div>

      <div className="relative z-10 w-full max-w-md bg-neutral-900 rounded-xl shadow-lg p-8 border border-neutral-700">
        <h1 className="text-3xl font-bold mb-6 text-white">Log In</h1>
        <form className="flex flex-col gap-4" onSubmit={handleSubmit}>
          <label htmlFor="email" className="font-medium text-gray-300">Email</label>
          <input id="email" type="email" className="border border-neutral-600 rounded px-3 py-2 bg-neutral-800 text-white placeholder-neutral-500 focus:ring-1 focus:ring-purple-500 focus:border-purple-500" placeholder="name@example.com" value={email} onChange={e => setEmail(e.target.value)} required />
          <label htmlFor="password" className="font-medium text-gray-300">Password</label>
          <input id="password" type="password" className="border border-neutral-600 rounded px-3 py-2 bg-neutral-800 text-white placeholder-neutral-500 focus:ring-1 focus:ring-purple-500 focus:border-purple-500" placeholder="••••••••" value={password} onChange={e => setPassword(e.target.value)} required />
          <button type="submit" className="mt-4 bg-purple-600 text-white py-2 rounded-lg font-semibold hover:bg-purple-700 transition disabled:opacity-60" disabled={loading}>{loading ? 'Logging In...' : 'Log In'}</button>
          {error && <div className="text-red-400 text-sm mt-2">{error}</div>}
          {success && <div className="text-green-400 text-sm mt-2">Login successful!</div>}
        </form>
        <p className="mt-4 text-sm text-center text-gray-400">Don't have an account? <a href="/signup" className="text-purple-400 hover:underline hover:text-purple-300">Sign up</a></p>
      </div>
    </div>
  );
} 