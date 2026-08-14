'use client';

import { useEffect, useRef, useState } from 'react';
import Navbar from '@/components/Navbar';
import ScanResultModal from '@/components/ScanResultModal';
import { ParticipantData } from '@/lib/db';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import {
  faCamera,
  faQrcode,
  faSync,
  faCheckCircle,
  faExclamationTriangle,
  faShieldHalved,
  faKeyboard,
} from '@fortawesome/free-solid-svg-icons';

export default function ScanPage() {
  const [isClient, setIsClient] = useState<boolean>(false);
  const [scannerActive, setScannerActive] = useState<boolean>(false);
  const [manualTokenInput, setManualTokenInput] = useState<string>('');
  const [isProcessing, setIsProcessing] = useState<boolean>(false);
  const [scanError, setScanError] = useState<string>('');

  // Modal State
  const [isModalOpen, setIsModalOpen] = useState<boolean>(false);
  const [scannedParticipant, setScannedParticipant] = useState<ParticipantData | null>(null);
  const [scanStatus, setScanStatus] = useState<'MARKED' | 'ALREADY_MARKED' | 'INVALID' | null>(null);
  const [modalMessage, setModalMessage] = useState<string>('');
  const [pendingQrToken, setPendingQrToken] = useState<string>('');

  const html5QrCodeRef = useRef<any>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  useEffect(() => {
    setIsClient(true);
    audioRef.current = new Audio('https://assets.mixkit.co/active_storage/sfx/2869/2869-preview.mp3');
  }, []);

  const playBeep = () => {
    try {
      if (audioRef.current) {
        audioRef.current.currentTime = 0;
        audioRef.current.play().catch(() => {});
      }
    } catch (e) {}
  };

  const handleScanSuccess = async (decodedText: string) => {
    if (isProcessing || isModalOpen) return;

    try {
      setIsProcessing(true);
      playBeep();
      setPendingQrToken(decodedText);

      // Call API to fetch participant info & validate QR pass
      const res = await fetch('/api/scan', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ qrToken: decodedText }),
      });

      const data = await res.json();

      if (!res.ok || !data.success) {
        setScanError(data.error || 'Invalid or unregistered QR pass.');
        setTimeout(() => setScanError(''), 3000);
        return;
      }

      setScannedParticipant(data.participant);
      setScanStatus(data.status); // 'MARKED' or 'ALREADY_MARKED'
      setModalMessage(data.message || '');
      setIsModalOpen(true);
    } catch (err: any) {
      setScanError(err.message || 'Scan verification failed');
      setTimeout(() => setScanError(''), 3000);
    } finally {
      setIsProcessing(false);
    }
  };

  // Start Camera
  const startScanner = async () => {
    setScanError('');
    try {
      const { Html5Qrcode } = await import('html5-qrcode');
      if (html5QrCodeRef.current) {
        await html5QrCodeRef.current.stop().catch(() => {});
      }

      const html5QrCode = new Html5Qrcode('qr-reader');
      html5QrCodeRef.current = html5QrCode;

      await html5QrCode.start(
        { facingMode: 'environment' },
        {
          fps: 10,
          qrbox: { width: 250, height: 250 },
        },
        (decodedText) => {
          handleScanSuccess(decodedText);
        },
        () => {}
      );

      setScannerActive(true);
    } catch (err: any) {
      console.error('Camera activation failed:', err);
      setScanError('Could not access camera. Please allow camera permissions or enter QR token manually.');
      setScannerActive(false);
    }
  };

  // Stop Camera
  const stopScanner = async () => {
    if (html5QrCodeRef.current) {
      try {
        await html5QrCodeRef.current.stop();
        html5QrCodeRef.current = null;
      } catch (err) {}
    }
    setScannerActive(false);
  };

  // Action 1: Confirm Mark Attendance (Auto-completion or "Scan Next" button)
  const handleConfirmMark = async () => {
    setIsModalOpen(false);
    setScannedParticipant(null);

    // If scan was already marked atomically via backend, attendance is persisted!
    // Resume scanner immediately
  };

  // Action 2: Reject Button (Do NOT mark attendance & revert if needed)
  const handleRejectScan = async () => {
    setIsModalOpen(false);
    if (scannedParticipant && pendingQrToken) {
      try {
        // Revert attendance status to UNMARKED if volunteer rejected scan
        await fetch(`/api/participants/${scannedParticipant.id}`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ attendanceStatus: 'UNMARKED' }),
        });
      } catch (e) {}
    }
    setScannedParticipant(null);
  };

  const handleManualSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (manualTokenInput.trim()) {
      handleScanSuccess(manualTokenInput.trim());
      setManualTokenInput('');
    }
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col">
      <Navbar />

      <main className="flex-1 max-w-2xl w-full mx-auto px-4 py-8 space-y-6">
        {/* Header Title */}
        <div className="text-center space-y-2">
          <div className="inline-flex items-center space-x-2 px-3.5 py-1.5 rounded-full bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 text-xs font-bold uppercase tracking-wider">
            <FontAwesomeIcon icon={faShieldHalved} className="h-3.5 w-3.5" />
            <span>Volunteer Entrance Gate Scanner</span>
          </div>
          <h1 className="text-3xl font-extrabold text-white tracking-tight">QR Attendance Scanner</h1>
          <p className="text-slate-400 text-xs sm:text-sm">
            Optimized for simultaneous volunteer mobile scanning with instant duplicate detection.
          </p>
        </div>

        {/* Camera Scanner Container Card */}
        <div className="p-6 rounded-3xl bg-slate-900 border border-slate-800 shadow-2xl space-y-6 text-center">
          <div className="relative w-full max-w-sm mx-auto overflow-hidden rounded-2xl bg-slate-950 border border-slate-800 min-h-[300px] flex items-center justify-center">
            {/* HTML5 QR Code Container */}
            <div id="qr-reader" className="w-full h-full" />

            {!scannerActive && (
              <div className="p-6 text-center space-y-4">
                <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-indigo-500/10 text-indigo-400 border border-indigo-500/20">
                  <FontAwesomeIcon icon={faCamera} className="h-8 w-8" />
                </div>
                <div className="space-y-1">
                  <h3 className="text-base font-bold text-white">Camera Offline</h3>
                  <p className="text-xs text-slate-400">Click below to activate rear camera scanning.</p>
                </div>
                <button
                  onClick={startScanner}
                  className="px-6 py-3 rounded-xl bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-500 hover:to-purple-500 text-white font-bold text-sm shadow-lg shadow-indigo-600/30 transition-all active:scale-[0.98]"
                >
                  Start Camera Scanner
                </button>
              </div>
            )}
          </div>

          {/* Scanner Controls */}
          {scannerActive && (
            <button
              onClick={stopScanner}
              className="px-5 py-2 rounded-xl bg-slate-800 text-slate-300 hover:bg-slate-700 font-semibold text-xs transition-colors"
            >
              Stop Camera
            </button>
          )}

          {/* Error Message Feedback */}
          {scanError && (
            <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-400 text-xs font-semibold flex items-center justify-center space-x-2">
              <FontAwesomeIcon icon={faExclamationTriangle} className="h-4 w-4" />
              <span>{scanError}</span>
            </div>
          )}
        </div>

        {/* Manual Token Backup Scanner */}
        <div className="p-6 rounded-3xl bg-slate-900 border border-slate-800 shadow-xl space-y-4">
          <h2 className="text-sm font-bold text-white flex items-center space-x-2">
            <FontAwesomeIcon icon={faKeyboard} className="h-4 w-4 text-indigo-400" />
            <span>Manual Pass Token Input</span>
          </h2>

          <form onSubmit={handleManualSubmit} className="flex gap-2">
            <input
              type="text"
              placeholder="Paste or type QR Pass Token..."
              value={manualTokenInput}
              onChange={(e) => setManualTokenInput(e.target.value)}
              className="flex-1 rounded-xl bg-slate-950 border border-slate-700 px-4 py-2 text-sm text-white placeholder-slate-500 focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 font-mono"
            />
            <button
              type="submit"
              disabled={isProcessing}
              className="px-5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-semibold text-xs shadow-md transition-all"
            >
              {isProcessing ? 'Validating...' : 'Scan Pass'}
            </button>
          </form>
        </div>

        {/* Scan Result Modal Popup (3-second auto-marking with Reject & Scan Next) */}
        <ScanResultModal
          isOpen={isModalOpen}
          participant={scannedParticipant}
          status={scanStatus}
          message={modalMessage}
          onConfirmMark={handleConfirmMark}
          onReject={handleRejectScan}
        />
      </main>
    </div>
  );
}
