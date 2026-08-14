'use client';

import Link from 'next/link';
import Navbar from '@/components/Navbar';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import {
  faQrcode,
  faUsers,
  faCamera,
  faTicket,
  faShieldHalved,
  faBolt,
  faPaste,
  faArrowRight,
  faChartPie,
  faLock,
} from '@fortawesome/free-solid-svg-icons';

export default function HomePage() {
  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col">
      <Navbar />

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 py-12 space-y-12">
        {/* Hero Section */}
        <div className="text-center space-y-6 max-w-3xl mx-auto pt-4">
          <div className="inline-flex items-center space-x-2 px-4 py-1.5 rounded-full bg-gradient-to-r from-indigo-500/10 via-purple-500/10 to-pink-500/10 border border-indigo-500/30 text-indigo-400 text-xs font-bold uppercase tracking-widest shadow-lg shadow-indigo-500/10">
            <FontAwesomeIcon icon={faShieldHalved} className="h-4 w-4" />
            <span>Production Ready Event Platform</span>
          </div>

          <h1 className="text-4xl sm:text-5xl lg:text-6xl font-black text-white tracking-tight leading-tight">
            Event Registration & <br />
            <span className="bg-gradient-to-r from-indigo-400 via-purple-400 to-pink-400 bg-clip-text text-transparent">
              QR Attendance Pass System
            </span>
          </h1>

          <p className="text-slate-400 text-base sm:text-lg leading-relaxed">
            High-performance event management engineered for 200+ participants with 5–6 volunteers scanning QR passes simultaneously with zero duplicate scan race conditions.
          </p>

          {/* Quick CTA Buttons */}
          <div className="flex flex-wrap items-center justify-center gap-4 pt-2">
            <Link
              href="/generate"
              className="flex items-center space-x-2 px-6 py-3.5 rounded-2xl bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-500 hover:to-purple-500 text-white font-bold text-sm shadow-xl shadow-indigo-600/30 transition-all duration-200 active:scale-[0.98]"
            >
              <FontAwesomeIcon icon={faTicket} className="h-4 w-4" />
              <span>Generate QR Pass</span>
            </Link>

            <Link
              href="/scan"
              className="flex items-center space-x-2 px-6 py-3.5 rounded-2xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-sm shadow-xl shadow-emerald-600/30 transition-all duration-200 active:scale-[0.98]"
            >
              <FontAwesomeIcon icon={faCamera} className="h-4 w-4" />
              <span>Launch QR Scanner</span>
            </Link>
          </div>
        </div>

        {/* Feature Cards Grid */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 pt-6">
          {/* Card 1: Generate Pass */}
          <div className="p-8 rounded-3xl bg-slate-900 border border-slate-800 hover:border-indigo-500/50 transition-all group flex flex-col justify-between space-y-6">
            <div className="space-y-4">
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-indigo-500/10 text-indigo-400 border border-indigo-500/20 group-hover:scale-110 transition-transform">
                <FontAwesomeIcon icon={faPaste} className="h-6 w-6" />
              </div>
              <h3 className="text-xl font-bold text-white">Google Sheet Row Paste & QR Generator</h3>
              <p className="text-sm text-slate-400 leading-relaxed">
                Paste raw tab-separated Google Sheet rows directly or use the manual registration form to generate high-resolution official QR access passes.
              </p>
            </div>
            <Link
              href="/generate"
              className="inline-flex items-center space-x-2 text-sm font-bold text-indigo-400 hover:text-indigo-300 transition-colors"
            >
              <span>Go to Pass Generator</span>
              <FontAwesomeIcon icon={faArrowRight} className="h-4 w-4" />
            </Link>
          </div>

          {/* Card 2: Volunteer QR Scanner */}
          <div className="p-8 rounded-3xl bg-slate-900 border border-slate-800 hover:border-emerald-500/50 transition-all group flex flex-col justify-between space-y-6">
            <div className="space-y-4">
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 group-hover:scale-110 transition-transform">
                <FontAwesomeIcon icon={faCamera} className="h-6 w-6" />
              </div>
              <h3 className="text-xl font-bold text-white">5–6 Simultaneous Scanners</h3>
              <p className="text-sm text-slate-400 leading-relaxed">
                Mobile WebRTC camera scanning with 3-second auto-marking, Reject action, and atomic PostgreSQL transactions preventing duplicate check-ins.
              </p>
            </div>
            <Link
              href="/scan"
              className="inline-flex items-center space-x-2 text-sm font-bold text-emerald-400 hover:text-emerald-300 transition-colors"
            >
              <span>Open Scanner App</span>
              <FontAwesomeIcon icon={faArrowRight} className="h-4 w-4" />
            </Link>
          </div>

          {/* Card 3: Admin Dashboard */}
          <div className="p-8 rounded-3xl bg-slate-900 border border-slate-800 hover:border-purple-500/50 transition-all group flex flex-col justify-between space-y-6">
            <div className="space-y-4">
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-purple-500/10 text-purple-400 border border-purple-500/20 group-hover:scale-110 transition-transform">
                <FontAwesomeIcon icon={faUsers} className="h-6 w-6" />
              </div>
              <h3 className="text-xl font-bold text-white">Participants & Attendance Admin</h3>
              <p className="text-sm text-slate-400 leading-relaxed">
                Live search, attendance filters, manual attendance toggling, view saved QR passes, delete controls, and one-click CSV exporting.
              </p>
            </div>
            <Link
              href="/participants"
              className="inline-flex items-center space-x-2 text-sm font-bold text-purple-400 hover:text-purple-300 transition-colors"
            >
              <span>Open Admin Dashboard</span>
              <FontAwesomeIcon icon={faArrowRight} className="h-4 w-4" />
            </Link>
          </div>
        </div>

        {/* System Highlights Banner */}
        <div className="p-8 rounded-3xl bg-gradient-to-r from-slate-900 via-indigo-950/40 to-slate-900 border border-indigo-500/20 shadow-2xl space-y-6">
          <h2 className="text-xl font-bold text-white flex items-center space-x-3">
            <FontAwesomeIcon icon={faBolt} className="h-5 w-5 text-indigo-400" />
            <span>Architecture & Concurrency Guarantee</span>
          </h2>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-6 text-slate-300 text-sm">
            <div className="space-y-1">
              <h4 className="font-bold text-white flex items-center space-x-2">
                <FontAwesomeIcon icon={faLock} className="h-3.5 w-3.5 text-indigo-400" />
                <span>Atomic Concurrency</span>
              </h4>
              <p className="text-xs text-slate-400">
                PostgreSQL transactional conditional updates isolate requests so simultaneous scans of the same pass never create duplicate records.
              </p>
            </div>

            <div className="space-y-1">
              <h4 className="font-bold text-white flex items-center space-x-2">
                <FontAwesomeIcon icon={faQrcode} className="h-3.5 w-3.5 text-emerald-400" />
                <span>Persistent Pass Identifiers</span>
              </h4>
              <p className="text-xs text-slate-400">
                Each participant possesses a permanent unique QR token (`qrToken`) saved in PostgreSQL and re-rendered consistently on `/participants`.
              </p>
            </div>

            <div className="space-y-1">
              <h4 className="font-bold text-white flex items-center space-x-2">
                <FontAwesomeIcon icon={faChartPie} className="h-3.5 w-3.5 text-purple-400" />
                <span>Rate-Limit Protection</span>
              </h4>
              <p className="text-xs text-slate-400">
                PostgreSQL is the single source of truth for check-ins, decoupling entrance gate scanners from external Google Sheets API rate limits.
              </p>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
