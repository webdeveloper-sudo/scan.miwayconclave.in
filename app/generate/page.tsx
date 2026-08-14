'use client';

import { useState } from 'react';
import Navbar from '@/components/Navbar';
import QRPassCard from '@/components/QRPassCard';
import { parseGoogleSheetRow, ParsedParticipantRow } from '@/lib/sheet-parser';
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

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col">
      <Navbar />

      <main className="flex-1 max-w-5xl w-full mx-auto px-4 py-8 space-y-8">
        {/* Page Header */}
        <div className="text-center space-y-3">
          <div className="inline-flex items-center space-x-2 px-3.5 py-1.5 rounded-full bg-indigo-500/10 border border-indigo-500/30 text-indigo-400 text-xs font-semibold uppercase tracking-wider">
            <FontAwesomeIcon icon={faQrcode} className="h-4 w-4" />
            <span>QR Pass Generator</span>
          </div>
          <h1 className="text-3xl sm:text-4xl font-extrabold text-white tracking-tight">
            Generate Participant QR Pass
          </h1>
          <p className="text-slate-400 text-sm max-w-xl mx-auto">
            Paste an unformatted Google Sheet row directly or fill in the manual user registration form to issue an official event QR pass.
          </p>
        </div>

        {/* Mode Selector Tabs (Top of Page Requirement) */}
        <div className="flex justify-center border-b border-slate-800 pb-4">
          <div className="inline-flex p-1.5 rounded-2xl bg-slate-900 border border-slate-800 shadow-lg">
            <button
              onClick={() => {
                setActiveTab('SHEET_PASTE');
                setErrorMsg('');
              }}
              className={`flex items-center space-x-2 px-6 py-2.5 rounded-xl font-semibold text-sm transition-all duration-200 ${
                activeTab === 'SHEET_PASTE'
                  ? 'bg-gradient-to-r from-indigo-600 to-purple-600 text-white shadow-md shadow-indigo-600/30'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              <FontAwesomeIcon icon={faPaste} className="h-4 w-4" />
              <span>Paste Google Sheet Row</span>
            </button>

            <button
              onClick={() => {
                setActiveTab('MANUAL_FORM');
                setErrorMsg('');
              }}
              className={`flex items-center space-x-2 px-6 py-2.5 rounded-xl font-semibold text-sm transition-all duration-200 ${
                activeTab === 'MANUAL_FORM'
                  ? 'bg-gradient-to-r from-indigo-600 to-purple-600 text-white shadow-md shadow-indigo-600/30'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              <FontAwesomeIcon icon={faUserPlus} className="h-4 w-4" />
              <span>ADD USER FORM</span>
            </button>
          </div>
        </div>

        {/* Tab Content 1: Google Sheet Row Textarea */}
        {activeTab === 'SHEET_PASTE' && (
          <div className="space-y-6">
            <div className="p-6 rounded-3xl bg-slate-900 border border-slate-800 shadow-xl space-y-4">
              <div className="flex items-center justify-between">
                <label className="block text-sm font-bold text-slate-200 flex items-center space-x-2">
                  <FontAwesomeIcon icon={faFileLines} className="h-4 w-4 text-indigo-400" />
                  <span>Google Sheet Row Clipboard</span>
                </label>
                <span className="text-xs text-indigo-400 bg-indigo-500/10 px-2.5 py-1 rounded-md border border-indigo-500/20">
                  Smart TSV Parser Active
                </span>
              </div>

              <textarea
                rows={4}
                value={rawPastedText}
                onChange={handleSheetPasteChange}
                placeholder="Paste row here. E.g.: 14/08/2026 10:00:00&#9;Self&#9;Rahul Sharma&#9;Senior Developer&#9;TechCorp&#9;9876543210&#9;Tamil Nadu&#9;Chennai&#9;rahul@example.com&#9;linkedin-url&#9;facebook-url&#9;instagram-url&#9;Delegate&#9;Gold&#9;Veg&#9;UTR123456&#9;1000"
                className="w-full rounded-2xl bg-slate-950 border border-slate-700/80 p-4 text-slate-100 placeholder-slate-500 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 font-mono text-xs resize-y"
              />

              <p className="text-xs text-slate-400 leading-relaxed">
                Tip: Copy any row directly from the registration Google Sheet (columns: Timestamp, regType, name, designation, institution, phone, state, district, email, etc.) and paste it here. The parser will extract the key details automatically and save the rest under custom fields.
              </p>
            </div>
          </div>
        )}

        {/* Editable Form Grid (Shown for both Sheet Paste & Manual Form) */}
        <div className="p-6 sm:p-8 rounded-3xl bg-slate-900 border border-slate-800 shadow-xl space-y-6">
          <div className="border-b border-slate-800 pb-4">
            <h2 className="text-lg font-bold text-white flex items-center space-x-2">
              <FontAwesomeIcon icon={faWandMagicSparkles} className="h-4 w-4 text-indigo-400" />
              <span>Participant Details Verification</span>
            </h2>
            <p className="text-xs text-slate-400">
              Verify or adjust the participant details before generating their unique QR pass.
            </p>
          </div>

          <form onSubmit={handleVerifyAndGenerate} className="space-y-6">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {/* Participant Name */}
              <div className="space-y-1.5">
                <label className="block text-xs font-semibold text-slate-300">
                  Participant Name <span className="text-rose-400">*</span>
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Rahul Sharma"
                  value={formData.name}
                  onChange={(e) => handleInputChange('name', e.target.value)}
                  className="w-full rounded-xl bg-slate-950 border border-slate-700 px-4 py-2.5 text-sm text-white placeholder-slate-500 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20"
                />
              </div>

              {/* Mobile Number */}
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
                  className="w-full rounded-xl bg-slate-950 border border-slate-700 px-4 py-2.5 text-sm text-white placeholder-slate-500 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20"
                />
              </div>

              {/* Email Address */}
              <div className="space-y-1.5">
                <label className="block text-xs font-semibold text-slate-300">Email Address</label>
                <input
                  type="email"
                  placeholder="e.g. rahul@example.com"
                  value={formData.email}
                  onChange={(e) => handleInputChange('email', e.target.value)}
                  className="w-full rounded-xl bg-slate-950 border border-slate-700 px-4 py-2.5 text-sm text-white placeholder-slate-500 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20"
                />
              </div>

              {/* Organization */}
              <div className="space-y-1.5">
                <label className="block text-xs font-semibold text-slate-300">Company / Organization</label>
                <input
                  type="text"
                  placeholder="e.g. TechCorp Solutions"
                  value={formData.organization}
                  onChange={(e) => handleInputChange('organization', e.target.value)}
                  className="w-full rounded-xl bg-slate-950 border border-slate-700 px-4 py-2.5 text-sm text-white placeholder-slate-500 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20"
                />
              </div>

              {/* Designation */}
              <div className="sm:col-span-2 space-y-1.5">
                <label className="block text-xs font-semibold text-slate-300">Designation / Role</label>
                <input
                  type="text"
                  placeholder="e.g. Senior Software Engineer"
                  value={formData.designation}
                  onChange={(e) => handleInputChange('designation', e.target.value)}
                  className="w-full rounded-xl bg-slate-950 border border-slate-700 px-4 py-2.5 text-sm text-white placeholder-slate-500 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20"
                />
              </div>
            </div>

            {/* Error Feedback */}
            {errorMsg && (
              <div className="p-4 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-400 text-sm font-medium">
                {errorMsg}
              </div>
            )}

            {/* Success Feedback */}
            {successMsg && (
              <div className="p-4 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 text-sm font-medium flex items-center space-x-2">
                <FontAwesomeIcon icon={faCheckCircle} className="h-4 w-4" />
                <span>{successMsg}</span>
              </div>
            )}

            {/* Submit Action Button */}
            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full flex items-center justify-center space-x-2 py-3.5 px-6 rounded-xl font-bold text-white bg-gradient-to-r from-indigo-600 via-purple-600 to-pink-600 hover:from-indigo-500 hover:to-pink-500 shadow-lg shadow-indigo-600/30 transition-all duration-200 active:scale-[0.99]"
            >
              {isSubmitting ? (
                <>
                  <FontAwesomeIcon icon={faSpinner} className="h-4 w-4 animate-spin" />
                  <span>Verifying & Generating QR...</span>
                </>
              ) : (
                <>
                  <FontAwesomeIcon icon={faQrcode} className="h-5 w-5" />
                  <span>Verify & Generate QR</span>
                </>
              )}
            </button>
          </form>
        </div>

        {/* Output QR Pass Card Component (Persistent in DB) */}
        {savedParticipant && (
          <div className="pt-4">
            <QRPassCard participant={savedParticipant} />
          </div>
        )}
      </main>
    </div>
  );
}
