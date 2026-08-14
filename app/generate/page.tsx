'use client';

import { useState } from 'react';
import Link from 'next/link';
import QRPassCard from '@/components/QRPassCard';
import { parseGoogleSheetRow } from '@/lib/sheet-parser';
import { ParticipantData } from '@/lib/db';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import {
  faPaste,
  faUserPlus,
  faCheckCircle,
  faQrcode,
  faWandMagicSparkles,
  faSpinner,
  faFileLines,
  faCamera,
  faUsers,
  faPowerOff,
  faShieldHalved,
} from '@fortawesome/free-solid-svg-icons';

export default function GeneratePage() {
  const [activeTab, setActiveTab] = useState<'SHEET_PASTE' | 'MANUAL_FORM'>('SHEET_PASTE');
  const [rawPastedText, setRawPastedText] = useState<string>('');
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [errorMsg, setErrorMsg] = useState<string>('');
  const [successMsg, setSuccessMsg] = useState<string>('');

  // Editable Form Data
  const [formData, setFormData] = useState({
    name: '',
    mobile: '',
    email: '',
    organization: '',
    designation: '',
    customFields: {} as any,
  });

  // Saved Participant output after verification
  const [savedParticipant, setSavedParticipant] = useState<ParticipantData | null>(null);

  // Handle Google Sheet Row Paste
  const handleSheetPasteChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    const text = e.target.value;
    setRawPastedText(text);
    setErrorMsg('');

    if (text.trim()) {
      const parsed = parseGoogleSheetRow(text);
      setFormData({
        name: parsed.name,
        mobile: parsed.mobile,
        email: parsed.email,
        organization: parsed.organization,
        designation: parsed.designation,
        customFields: parsed.customFields || {},
      });
    }
  };

  const handleInputChange = (field: string, value: string) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
  };

  const handleVerifyAndGenerate = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    setSuccessMsg('');

    if (!formData.name.trim()) {
      setErrorMsg('Participant Name is required.');
      return;
    }
    if (!formData.mobile.trim() || formData.mobile.replace(/\D/g, '').length < 8) {
      setErrorMsg('Valid Mobile Number (at least 8-10 digits) is required.');
      return;
    }

    try {
      setIsSubmitting(true);
      const res = await fetch('/api/participants', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formData),
      });

      const data = await res.json();

      if (!res.ok || !data.success) {
        throw new Error(data.error || 'Failed to generate QR pass.');
      }

      setSavedParticipant(data.data);
      setSuccessMsg('Participant verified & QR pass generated successfully!');
    } catch (err: any) {
      setErrorMsg(err.message || 'An error occurred while generating the QR pass.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleLogout = () => {
    localStorage.removeItem('miway_conclave_auth_v1');
    document.cookie = 'miway_auth_session=; max-age=0; path=/;';
    window.location.reload();
  };

  return (
    <div className="min-h-screen bg-[#050E1A] text-slate-100 flex flex-col justify-between">
      {/* Top Header Bar */}
      <header className="sticky top-0 z-30 w-full bg-[#0A1628]/95 backdrop-blur-md border-b border-white/10 px-4 py-2.5">
        <div className="max-w-4xl mx-auto flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <img
              src="/iq_ai_logo.webp"
              alt="MIWAY Conclave"
              className="h-8 sm:h-9 w-auto object-contain"
              onError={(e) => {
                (e.target as HTMLElement).style.display = 'none';
              }}
            />
            <div>
              <div className="text-sm font-bold text-white leading-tight">
                MIWAY Conclave 2026
              </div>
              <div className="text-[10px] font-semibold text-[#FF9800] uppercase tracking-wider">
                Pass Generator
              </div>
            </div>
          </div>

          <button
            onClick={handleLogout}
            title="Lock Session"
            className="flex items-center space-x-1.5 px-3 py-1.5 rounded-lg bg-white/5 hover:bg-rose-500/20 text-slate-300 hover:text-rose-400 border border-white/10 text-xs font-medium transition-colors"
          >
            <FontAwesomeIcon icon={faPowerOff} className="h-3 w-3" />
            <span className="hidden sm:inline">Lock</span>
          </button>
        </div>
      </header>

      {/* Main Content Area */}
      <main className="flex-1 max-w-4xl w-full mx-auto px-4 py-6 space-y-6">
        {/* Dual Navigation Buttons at the Top */}
        <div className="grid grid-cols-2 gap-3 max-w-xl mx-auto">
          {/* Button 1: QR Scanner */}
          <Link
            href="/"
            className="flex items-center justify-center space-x-2 py-3 px-4 rounded-2xl bg-gradient-to-r from-[#1565C0] to-[#2196F3] hover:opacity-95 text-white font-bold text-xs sm:text-sm shadow-lg shadow-[#1565C0]/25 transition-all duration-150 active:scale-[0.98]"
          >
            <FontAwesomeIcon icon={faCamera} className="h-4 w-4" />
            <span>QR Scanner</span>
          </Link>

          {/* Button 2: Participants */}
          <Link
            href="/participants"
            className="flex items-center justify-center space-x-2 py-3 px-4 rounded-2xl bg-gradient-to-r from-[#0D47A1] to-[#1976D2] hover:opacity-95 text-white font-bold text-xs sm:text-sm shadow-lg shadow-[#0D47A1]/25 transition-all duration-150 active:scale-[0.98]"
          >
            <FontAwesomeIcon icon={faUsers} className="h-4 w-4" />
            <span>Participants</span>
          </Link>
        </div>

        {/* Page Header */}
        <div className="text-center space-y-1.5 pt-2">
          <div className="inline-flex items-center space-x-2 px-3 py-1 rounded-full bg-[#E65100]/15 border border-[#E65100]/30 text-[#FF9800] text-xs font-semibold uppercase tracking-wider">
            <FontAwesomeIcon icon={faQrcode} className="h-3.5 w-3.5" />
            <span>Pass Creation Engine</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight">
            Generate Participant QR Pass
          </h1>
          <p className="text-xs text-slate-400 max-w-lg mx-auto">
            Paste an unformatted Google Sheet row directly or fill in the manual registration form to issue an official event QR pass.
          </p>
        </div>

        {/* Mode Selector Tabs */}
        <div className="flex justify-center">
          <div className="inline-flex p-1.5 rounded-2xl bg-[#0A1628] border border-white/10 shadow-lg">
            <button
              onClick={() => {
                setActiveTab('SHEET_PASTE');
                setErrorMsg('');
              }}
              className={`flex items-center space-x-2 px-5 py-2.5 rounded-xl font-bold text-xs transition-all duration-150 ${
                activeTab === 'SHEET_PASTE'
                  ? 'bg-gradient-to-r from-[#E65100] to-[#FF6B35] text-white shadow-md shadow-[#E65100]/30'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              <FontAwesomeIcon icon={faPaste} className="h-3.5 w-3.5" />
              <span>Paste Google Sheet Row</span>
            </button>

            <button
              onClick={() => {
                setActiveTab('MANUAL_FORM');
                setErrorMsg('');
              }}
              className={`flex items-center space-x-2 px-5 py-2.5 rounded-xl font-bold text-xs transition-all duration-150 ${
                activeTab === 'MANUAL_FORM'
                  ? 'bg-gradient-to-r from-[#1565C0] to-[#2196F3] text-white shadow-md shadow-[#1565C0]/30'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              <FontAwesomeIcon icon={faUserPlus} className="h-3.5 w-3.5" />
              <span>Add User Form</span>
            </button>
          </div>
        </div>

        {/* Tab 1: Google Sheet Row Clipboard */}
        {activeTab === 'SHEET_PASTE' && (
          <div className="glass-card rounded-3xl p-5 sm:p-6 border border-white/10 space-y-3 shadow-xl">
            <div className="flex items-center justify-between">
              <label className="text-xs font-bold text-slate-200 flex items-center space-x-2">
                <FontAwesomeIcon icon={faFileLines} className="h-4 w-4 text-[#FF9800]" />
                <span>Google Sheet Row Clipboard</span>
              </label>
              <span className="text-[10px] font-semibold text-[#90CAF9] bg-[#1565C0]/20 px-2.5 py-0.5 rounded-md border border-[#1565C0]/30">
                TSV Smart Parser
              </span>
            </div>

            <textarea
              rows={3}
              value={rawPastedText}
              onChange={handleSheetPasteChange}
              placeholder="Paste row here directly from Google Sheets (columns: Name, Phone, Email, Org, Designation...)"
              className="w-full rounded-xl bg-[#050E1A] border border-white/15 p-3 text-slate-100 placeholder-slate-500 focus:border-[#2196F3] focus:ring-1 focus:ring-[#2196F3] font-mono text-xs resize-y"
            />

            <p className="text-[11px] text-slate-400 leading-relaxed">
              💡 Tip: Copy any row directly from the registration Google Sheet and paste it above. Key fields will populate automatically.
            </p>
          </div>
        )}

        {/* Editable Form Card */}
        <div className="glass-card rounded-3xl p-5 sm:p-7 border border-white/10 space-y-5 shadow-xl">
          <div className="border-b border-white/10 pb-3 flex items-center justify-between">
            <div>
              <h2 className="text-base font-bold text-white flex items-center space-x-2">
                <FontAwesomeIcon icon={faWandMagicSparkles} className="h-4 w-4 text-[#2196F3]" />
                <span>Participant Details Verification</span>
              </h2>
              <p className="text-xs text-slate-400">
                Verify or adjust participant details before generating their unique QR pass.
              </p>
            </div>
          </div>

          <form onSubmit={handleVerifyAndGenerate} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {/* Name */}
              <div className="space-y-1.5">
                <label className="block text-xs font-semibold text-slate-300">
                  Participant Name <span className="text-rose-400">*</span>
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Dr. Rajesh Kumar"
                  value={formData.name}
                  onChange={(e) => handleInputChange('name', e.target.value)}
                  className="w-full rounded-xl bg-[#050E1A] border border-white/15 px-3.5 py-2.5 text-xs sm:text-sm text-white placeholder-slate-500 focus:border-[#2196F3] focus:ring-1 focus:ring-[#2196F3]"
                />
              </div>

              {/* Mobile */}
              <div className="space-y-1.5">
                <label className="block text-xs font-semibold text-slate-300">
                  Mobile Number <span className="text-rose-400">*</span>
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. 9876543210"
                  value={formData.mobile}
                  onChange={(e) => handleInputChange('mobile', e.target.value)}
                  className="w-full rounded-xl bg-[#050E1A] border border-white/15 px-3.5 py-2.5 text-xs sm:text-sm text-white placeholder-slate-500 focus:border-[#2196F3] focus:ring-1 focus:ring-[#2196F3]"
                />
              </div>

              {/* Email */}
              <div className="space-y-1.5">
                <label className="block text-xs font-semibold text-slate-300">Email Address</label>
                <input
                  type="email"
                  placeholder="e.g. rajesh@school.edu"
                  value={formData.email}
                  onChange={(e) => handleInputChange('email', e.target.value)}
                  className="w-full rounded-xl bg-[#050E1A] border border-white/15 px-3.5 py-2.5 text-xs sm:text-sm text-white placeholder-slate-500 focus:border-[#2196F3] focus:ring-1 focus:ring-[#2196F3]"
                />
              </div>

              {/* Organization */}
              <div className="space-y-1.5">
                <label className="block text-xs font-semibold text-slate-300">School / Institution / Org</label>
                <input
                  type="text"
                  placeholder="e.g. Achariya School of Excellence"
                  value={formData.organization}
                  onChange={(e) => handleInputChange('organization', e.target.value)}
                  className="w-full rounded-xl bg-[#050E1A] border border-white/15 px-3.5 py-2.5 text-xs sm:text-sm text-white placeholder-slate-500 focus:border-[#2196F3] focus:ring-1 focus:ring-[#2196F3]"
                />
              </div>

              {/* Designation */}
              <div className="sm:col-span-2 space-y-1.5">
                <label className="block text-xs font-semibold text-slate-300">Designation / Role</label>
                <input
                  type="text"
                  placeholder="e.g. Principal / Senior Educator"
                  value={formData.designation}
                  onChange={(e) => handleInputChange('designation', e.target.value)}
                  className="w-full rounded-xl bg-[#050E1A] border border-white/15 px-3.5 py-2.5 text-xs sm:text-sm text-white placeholder-slate-500 focus:border-[#2196F3] focus:ring-1 focus:ring-[#2196F3]"
                />
              </div>
            </div>

            {/* Error Message */}
            {errorMsg && (
              <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-400 text-xs font-medium">
                {errorMsg}
              </div>
            )}

            {/* Success Message */}
            {successMsg && (
              <div className="p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 text-xs font-medium flex items-center space-x-2">
                <FontAwesomeIcon icon={faCheckCircle} className="h-4 w-4 flex-shrink-0" />
                <span>{successMsg}</span>
              </div>
            )}

            {/* Submit Button */}
            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full flex items-center justify-center space-x-2 py-3.5 px-6 rounded-xl font-bold text-white text-sm bg-gradient-to-r from-[#E65100] via-[#FF6B35] to-[#1565C0] hover:opacity-95 shadow-lg shadow-[#E65100]/25 transition-all duration-200 active:scale-[0.99] disabled:opacity-50"
            >
              {isSubmitting ? (
                <>
                  <FontAwesomeIcon icon={faSpinner} className="h-4 w-4 animate-spin" />
                  <span>Verifying & Generating Pass...</span>
                </>
              ) : (
                <>
                  <FontAwesomeIcon icon={faQrcode} className="h-4 w-4" />
                  <span>Verify & Generate QR Pass</span>
                </>
              )}
            </button>
          </form>
        </div>

        {/* Output QR Pass Card */}
        {savedParticipant && (
          <div className="pt-2">
            <QRPassCard participant={savedParticipant} />
          </div>
        )}
      </main>

      {/* Subtle Footer */}
      <footer className="py-4 text-center text-[11px] text-slate-400 border-t border-white/10">
        © 2026 MIWAY Conclave | Pass Generator Engine
      </footer>
    </div>
  );
}
