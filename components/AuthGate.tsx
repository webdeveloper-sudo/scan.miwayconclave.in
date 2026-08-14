'use client';

import { useState, useEffect, ReactNode } from 'react';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import {
  faLock,
  faKey,
  faShieldHalved,
  faArrowRight,
  faEye,
  faEyeSlash,
  faCircleExclamation,
} from '@fortawesome/free-solid-svg-icons';

const ACCESS_CODE = 'miwayconclave@26';
const AUTH_STORAGE_KEY = 'miway_conclave_auth_v1';
const AUTH_COOKIE_NAME = 'miway_auth_session';
const ONE_WEEK_MS = 7 * 24 * 60 * 60 * 1000; // 7 days (1 week) session

export default function AuthGate({ children }: { children: ReactNode }) {
  const [isAuthenticated, setIsAuthenticated] = useState<boolean | null>(null);
  const [inputCode, setInputCode] = useState<string>('');
  const [showPassword, setShowPassword] = useState<boolean>(false);
  const [errorMsg, setErrorMsg] = useState<string>('');
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [shake, setShake] = useState<boolean>(false);

  useEffect(() => {
    // 1. Check localStorage for active session
    try {
      const stored = localStorage.getItem(AUTH_STORAGE_KEY);
      if (stored) {
        const parsed = JSON.parse(stored);
        const now = Date.now();
        if (parsed.authenticated && parsed.expiresAt && now < parsed.expiresAt) {
          setIsAuthenticated(true);
          return;
        }
      }
    } catch (e) {
      console.error('Error reading localStorage auth', e);
    }

    // 2. Check document.cookie as fallback
    try {
      const cookies = document.cookie.split(';');
      const sessionCookie = cookies.find((c) => c.trim().startsWith(`${AUTH_COOKIE_NAME}=`));
      if (sessionCookie) {
        const val = sessionCookie.split('=')[1];
        if (val === 'authenticated') {
          setIsAuthenticated(true);
          return;
        }
      }
    } catch (e) {
      console.error('Error reading cookie auth', e);
    }

    setIsAuthenticated(false);
  }, []);

  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    setIsSubmitting(true);

    if (inputCode.trim() === ACCESS_CODE) {
      const expiresAt = Date.now() + ONE_WEEK_MS;
      const authData = {
        authenticated: true,
        authenticatedAt: Date.now(),
        expiresAt,
      };

      // Set localStorage
      localStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify(authData));

      // Set cookie for 7 days
      const maxAgeSeconds = 7 * 24 * 60 * 60;
      document.cookie = `${AUTH_COOKIE_NAME}=authenticated; max-age=${maxAgeSeconds}; path=/; SameSite=Lax`;

      setIsAuthenticated(true);
      setInputCode('');
    } else {
      setShake(true);
      setErrorMsg('Incorrect Access Code. Please verify and try again.');
      setTimeout(() => setShake(false), 600);
    }
    setIsSubmitting(false);
  };

  // Initial loading spinner while checking security session
  if (isAuthenticated === null) {
    return (
      <div className="min-h-screen bg-[#050E1A] flex items-center justify-center">
        <div className="flex flex-col items-center space-y-4">
          <div className="w-12 h-12 rounded-full border-2 border-[#1565C0] border-t-transparent animate-spin" />
          <p className="text-xs font-semibold uppercase tracking-widest text-[#90CAF9]">
            Verifying Security Session...
          </p>
        </div>
      </div>
    );
  }

  // If unauthenticated, show high-tech access code security barrier
  if (!isAuthenticated) {
    return (
      <div className="min-h-screen bg-gradient-to-b from-[#050E1A] via-[#0A1929] to-[#050E1A] text-slate-100 flex flex-col items-center justify-center p-4 relative overflow-hidden">
        {/* Background Ambient Glows */}
        <div className="absolute top-1/4 -left-20 w-80 h-80 bg-[#1565C0]/20 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute bottom-1/4 -right-20 w-80 h-80 bg-[#E65100]/15 rounded-full blur-3xl pointer-events-none" />

        <div className="relative w-full max-w-md">
          {/* Main Card */}
          <div
            className={`glass-card rounded-3xl p-6 sm:p-8 shadow-2xl border border-white/10 space-y-6 ${
              shake ? 'animate-bounce' : ''
            }`}
          >
            {/* Logo and Branding Header */}
            <div className="text-center space-y-3">
              <div className="flex justify-center items-center">
                <div className="relative px-4 py-2 rounded-2xl bg-white/5 border border-white/10 backdrop-blur-md">
                  <img
                    src="/iq_ai_logo.webp"
                    alt="MIWAY Conclave 2026 Logo"
                    className="h-12 sm:h-14 w-auto object-contain mx-auto"
                    onError={(e) => {
                      (e.target as HTMLElement).style.display = 'none';
                    }}
                  />
                </div>
              </div>

              <div className="inline-flex items-center space-x-2 px-3 py-1 rounded-full bg-[#1565C0]/15 border border-[#1565C0]/30 text-[#90CAF9] text-[11px] font-semibold tracking-wider uppercase">
                <FontAwesomeIcon icon={faShieldHalved} className="h-3 w-3" />
                <span>Protected Event Portal</span>
              </div>

              <h1 className="text-2xl font-extrabold text-white tracking-tight">
                Staff & Volunteer Access
              </h1>
              <p className="text-xs text-slate-400 max-w-xs mx-auto leading-relaxed">
                Please enter the authorized pass code to access the QR attendance scanner and participant management system.
              </p>
            </div>

            {/* Form */}
            <form onSubmit={handleLogin} className="space-y-4">
              <div className="space-y-1.5">
                <label className="block text-xs font-semibold text-slate-300">
                  Access Security Code
                </label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
                    <FontAwesomeIcon icon={faKey} className="h-4 w-4" />
                  </div>
                  <input
                    type={showPassword ? 'text' : 'password'}
                    required
                    autoFocus
                    value={inputCode}
                    onChange={(e) => {
                      setInputCode(e.target.value);
                      setErrorMsg('');
                    }}
                    placeholder="Enter security code..."
                    className="w-full pl-10 pr-11 py-3 rounded-xl bg-[#050E1A] border border-white/15 text-white placeholder-slate-500 text-sm focus:border-[#2196F3] focus:ring-2 focus:ring-[#2196F3]/30 transition-all font-mono"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute inset-y-0 right-0 pr-3.5 flex items-center text-slate-400 hover:text-slate-200 transition-colors"
                  >
                    <FontAwesomeIcon icon={showPassword ? faEyeSlash : faEye} className="h-4 w-4" />
                  </button>
                </div>
              </div>

              {/* Error Alert */}
              {errorMsg && (
                <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-400 text-xs font-medium flex items-center space-x-2">
                  <FontAwesomeIcon icon={faCircleExclamation} className="h-4 w-4 flex-shrink-0" />
                  <span>{errorMsg}</span>
                </div>
              )}

              {/* Submit CTA */}
              <button
                type="submit"
                disabled={isSubmitting}
                className="w-full flex items-center justify-center space-x-2 py-3.5 px-6 rounded-xl font-bold text-white text-sm bg-gradient-to-r from-[#1565C0] via-[#1E88E5] to-[#E65100] hover:opacity-95 shadow-lg shadow-[#1565C0]/25 transition-all duration-200 active:scale-[0.98]"
              >
                <span>Authenticate & Enter</span>
                <FontAwesomeIcon icon={faArrowRight} className="h-3.5 w-3.5" />
              </button>
            </form>

            {/* Session Info Notice */}
            <div className="pt-2 text-center border-t border-white/10">
              <p className="text-[11px] text-slate-400 flex items-center justify-center space-x-1.5">
                <FontAwesomeIcon icon={faLock} className="h-3 w-3 text-[#FF9800]" />
                <span>1-Week persistent volunteer session upon authentication</span>
              </p>
            </div>
          </div>

          {/* Footer Copyright */}
          <div className="text-center pt-6">
            <p className="text-[11px] text-slate-400">
              © 2026 MIWAY Conclave & Achariya School. All rights reserved.
            </p>
          </div>
        </div>
      </div>
    );
  }

  // Authenticated State -> Render App
  return <>{children}</>;
}
