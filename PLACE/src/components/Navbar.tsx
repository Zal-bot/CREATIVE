"use client";
import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { useAuth } from '@/hooks/useAuth';

const Navbar = () => {
  const { user, loading, signOut } = useAuth();



  return (
    <header className="w-full bg-white/80 dark:bg-gray-900/80 backdrop-blur border-b border-gray-100 dark:border-gray-800 sticky top-0 z-30">
      <nav className="max-w-7xl mx-auto flex items-center justify-between py-4 px-6 md:px-10">
        {/* Logo */}
        <div className="flex-1 flex items-center">
          <Link href="/" className="text-3xl font-bold select-none">
            <span className="text-purple-600 dark:text-purple-300 [text-shadow:_0_0_8px_theme(colors.purple.400)] dark:[text-shadow:_0_0_12px_theme(colors.purple.500)] transition-all duration-300 hover:[text-shadow:_0_0_16px_theme(colors.purple.500)] dark:hover:[text-shadow:_0_0_20px_theme(colors.purple.500)]">Creative</span> <span className="text-pink-500 dark:text-pink-300 [text-shadow:_0_0_8px_theme(colors.pink.300)] dark:[text-shadow:_0_0_12px_theme(colors.pink.500)] transition-all duration-300 hover:[text-shadow:_0_0_16px_theme(colors.pink.500)] dark:hover:[text-shadow:_0_0_20px_theme(colors.pink.500)]">/ Connect</span>
          </Link>
        </div>
        {/* Navigation Links */}
        <div className="hidden md:flex flex-1 justify-center gap-8 text-gray-700 dark:text-gray-200 font-medium text-base">
          <Link href="#how-it-works" className="hover:text-purple-600 dark:hover:text-purple-400 transition">How It Works</Link>
          <Link href="#features" className="hover:text-purple-600 dark:hover:text-purple-400 transition">Features</Link>
        </div>
        {/* Actions */}
        <div className="flex-1 flex items-center justify-end gap-4">
          {/* Auth Buttons */}
          {loading ? null : user ? (
            <>
              <Link href="/dashboard" className="px-5 py-2 rounded-lg border-2 border-purple-500 text-purple-600 dark:text-purple-400 font-semibold bg-white dark:bg-gray-900 hover:bg-purple-50 dark:hover:bg-gray-800 transition">Dashboard</Link>
              <button
                onClick={async () => { await signOut(); }}
                className="px-5 py-2 rounded-lg bg-gradient-to-r from-purple-600 to-pink-500 text-white font-semibold shadow hover:scale-105 transition"
              >
                Log Out
              </button>
            </>
          ) : (
            <>
              <Link href="/login" aria-label="Log in to your account" className="px-5 py-2 rounded-lg border-2 border-purple-500 text-purple-600 dark:text-purple-400 font-semibold bg-white dark:bg-gray-900 hover:bg-purple-50 dark:hover:bg-gray-800 transition">Log In</Link>
              <Link href="/signup" aria-label="Sign up for a new account" className="px-5 py-2 rounded-lg bg-gradient-to-r from-purple-600 to-pink-500 text-white font-semibold shadow hover:scale-105 transition">Sign Up</Link>
            </>
          )}
        </div>
      </nav>
    </header>
  );
};

export default Navbar; 