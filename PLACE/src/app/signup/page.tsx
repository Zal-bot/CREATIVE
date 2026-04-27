"use client";
import React, { useState } from 'react';
import { useAuth } from '@/hooks/useAuth';
import { SparklesCore } from '@/components/ui/SparklesCore';

const experienceLevels = [
  { value: 'beginner', label: 'Beginner' },
  { value: 'intermediate', label: 'Intermediate' },
  { value: 'expert', label: 'Expert' },
  { value: 'professional', label: 'Professional' },
];

export default function SignupPage() {
  const { signUp } = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [displayName, setDisplayName] = useState("");
  const [role, setRole] = useState<'creator' | 'connector'>('creator');
  const [bio, setBio] = useState("");
  const [portfolioUrl, setPortfolioUrl] = useState("");
  const [experienceLevel, setExperienceLevel] = useState('beginner');
  const [profileImageUrl, setProfileImageUrl] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  const validateUrl = (url: string) => {
    if (!url) return true;
    try {
      new URL(url);
      return true;
    } catch {
      return false;
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    setSuccess(false);
    if (!displayName.trim()) {
      setError('Display name is required.');
      setLoading(false);
      return;
    }
    if (portfolioUrl && !validateUrl(portfolioUrl)) {
      setError('Portfolio URL must be a valid URL.');
      setLoading(false);
      return;
    }
    // Pass all fields to signUp (update signUp logic to accept extra fields)
    const { error } = await signUp(email, password, role, {
      display_name: displayName,
      bio,
      portfolio_url: portfolioUrl,
      experience_level: experienceLevel,
      profile_image_url: profileImageUrl,
    });
    setLoading(false);
    if (error) {
      setError(error.message || 'Signup failed');
    } else {
      setSuccess(true);
    }
  };

  return (
    <div className="relative flex min-h-screen items-center justify-center bg-black">
      <div className="absolute inset-0 w-full h-full z-0">
        <SparklesCore
          id="tsparticles-signup"
          background="transparent"
          minSize={0.6}
          maxSize={1.4}
          particleDensity={100}
          className="w-full h-full"
          particleColor="#EC4899"
        />
      </div>

      <div className="relative z-10 w-full max-w-lg bg-neutral-900 rounded-xl shadow-lg p-8 border border-neutral-700 my-8">
        <h1 className="text-3xl font-bold mb-6 text-center text-white">Sign Up</h1>
        <form className="flex flex-col gap-4" onSubmit={handleSubmit}>
          <label htmlFor="email" className="font-medium text-gray-300">Email</label>
          <input id="email" type="email" className="border border-neutral-600 rounded px-3 py-2 bg-neutral-800 text-white placeholder-neutral-500 focus:ring-1 focus:ring-pink-500 focus:border-pink-500" placeholder="name@example.com" value={email} onChange={e => setEmail(e.target.value)} required />
          <label htmlFor="password" className="font-medium text-gray-300">Password</label>
          <input id="password" type="password" className="border border-neutral-600 rounded px-3 py-2 bg-neutral-800 text-white placeholder-neutral-500 focus:ring-1 focus:ring-pink-500 focus:border-pink-500" placeholder="••••••••" value={password} onChange={e => setPassword(e.target.value)} required />
          <label htmlFor="displayName" className="font-medium text-gray-300">Display Name</label>
          <input id="displayName" type="text" className="border border-neutral-600 rounded px-3 py-2 bg-neutral-800 text-white placeholder-neutral-500 focus:ring-1 focus:ring-pink-500 focus:border-pink-500" placeholder="Your name or brand" value={displayName} onChange={e => setDisplayName(e.target.value)} required />
          
          <label className="font-medium text-gray-300">Role</label>
          <div className="flex gap-4 mb-2 text-gray-300">
            <label className="flex items-center gap-2">
              <input type="radio" name="role" value="creator" checked={role === 'creator'} onChange={() => setRole('creator')} className="form-radio text-pink-500 focus:ring-pink-500" />
              Creator
            </label>
            <label className="flex items-center gap-2">
              <input type="radio" name="role" value="connector" checked={role === 'connector'} onChange={() => setRole('connector')} className="form-radio text-pink-500 focus:ring-pink-500" />
              Connector
            </label>
          </div>

          <label htmlFor="bio" className="font-medium text-gray-300">Bio <span className="text-neutral-500 text-xs">(optional)</span></label>
          <textarea id="bio" className="border border-neutral-600 rounded px-3 py-2 bg-neutral-800 text-white placeholder-neutral-500 focus:ring-1 focus:ring-pink-500 focus:border-pink-500" placeholder="Tell us about yourself" value={bio} onChange={e => setBio(e.target.value)} rows={3} />
          
          <label htmlFor="portfolioUrl" className="font-medium text-gray-300">Portfolio URL <span className="text-neutral-500 text-xs">(optional)</span></label>
          <input id="portfolioUrl" type="url" className="border border-neutral-600 rounded px-3 py-2 bg-neutral-800 text-white placeholder-neutral-500 focus:ring-1 focus:ring-pink-500 focus:border-pink-500" placeholder="https://yourportfolio.com" value={portfolioUrl} onChange={e => setPortfolioUrl(e.target.value)} />
          
          <label htmlFor="experienceLevel" className="font-medium text-gray-300">Experience Level</label>
          <select id="experienceLevel" className="border border-neutral-600 rounded px-3 py-2 bg-neutral-800 text-white focus:ring-1 focus:ring-pink-500 focus:border-pink-500" value={experienceLevel} onChange={e => setExperienceLevel(e.target.value)} required>
            {experienceLevels.map(level => (
              <option key={level.value} value={level.value} className="bg-neutral-800 text-white">{level.label}</option>
            ))}
          </select>
          
          <label htmlFor="profileImageUrl" className="font-medium text-gray-300">Profile Image URL <span className="text-neutral-500 text-xs">(optional)</span></label>
          <input id="profileImageUrl" type="url" className="border border-neutral-600 rounded px-3 py-2 bg-neutral-800 text-white placeholder-neutral-500 focus:ring-1 focus:ring-pink-500 focus:border-pink-500" placeholder="https://yourimage.com/avatar.png" value={profileImageUrl} onChange={e => setProfileImageUrl(e.target.value)} />
          
          <button type="submit" className="mt-4 bg-pink-500 text-white py-2 rounded-lg font-semibold hover:bg-pink-600 transition disabled:opacity-60" disabled={loading}>{loading ? 'Signing Up...' : 'Sign Up'}</button>
          {error && <div className="text-red-400 text-sm mt-2">{error}</div>}
          {success && <div className="text-green-400 text-sm mt-2">Account created! Please check your email to verify.</div>}
        </form>
        <p className="mt-4 text-sm text-center text-gray-400">Already have an account? <a href="/login" className="text-pink-400 hover:underline hover:text-pink-300">Log in</a></p>
      </div>
    </div>
  );
} 