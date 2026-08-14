'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import ScanResultModal from '@/components/ScanResultModal';
import { ParticipantData } from '@/lib/db';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import {
  faCamera,
  faQrcode,
  faKeyboard,
  faShieldHalved,
  faTicket,
  faUsers,
  faBolt,
  faPowerOff,
  faCheck,
  faExclamationTriangle,
  faArrowRight,
  faRotate,
  faTimes,
  faLightbulb,
} from '@fortawesome/free-solid-svg-icons';

export default function HomeScannerPage() {
  const [scannerActive, setScannerActive] = useState<boolean>(false);
  const [manualTokenInput, setManualTokenInput] = useState<string>('');
  const [isProcessing, setIsProcessing] = useState<boolean>(false);
  const [scanError, setScanError] = useState<string>('');
  const [cameras, setCameras] = useState<any[]>([]);
  const [selectedCameraId, setSelectedCameraId] = useState<string>('');
  const [torchOn, setTorchOn] = useState<boolean>(false);
  const [torchSupported, setTorchSupported] = useState<boolean>(false);

  // Modal State
  const [isModalOpen, setIsModalOpen] = useState<boolean>(false);
  const [scannedParticipant, setScannedParticipant] = useState<ParticipantData | null>(null);
  const [scanStatus, setScanStatus] = useState<'MARKED' | 'ALREADY_MARKED' | 'INVALID' | null>(null);
  const [modalMessage, setModalMessage] = useState<string>('');
  const [pendingQrToken, setPendingQrToken] = useState<string>('');

  const html5QrCodeRef = useRef<any>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  useEffect(() => {
    // Audio beep on scan
    audioRef.current = new Audio('https://assets.mixkit.co/active_storage/sfx/2869/2869-preview.mp3');

    return () => {
      // Clean up camera on unmount
      if (html5QrCodeRef.current) {
        try {
          html5QrCodeRef.current.stop().catch(() => {});
        } catch (e) {}
      }
    };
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

      // Verify QR Pass atomically with backend PostgreSQL
      const res = await fetch('/api/scan', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ qrToken: decodedText.trim() }),
      });

      const data = await res.json();

      if (!res.ok || !data.success) {
        setScanError(data.error || 'Invalid or unregistered QR pass.');
        setTimeout(() => setScanError(''), 4000);
        return;
      }

      setScannedParticipant(data.participant);
      setScanStatus(data.status); // 'MARKED' or 'ALREADY_MARKED'
      setModalMessage(data.message || '');
      setIsModalOpen(true);
    } catch (err: any) {
      setScanError(err.message || 'Scan verification error occurred.');
      setTimeout(() => setScanError(''), 4000);
    } finally {
      setIsProcessing(false);
    }
  };

  // Start Camera
  const startScanner = async (cameraId?: string) => {
    setScanError('');
    try {
      const { Html5Qrcode } = await import('html5-qrcode');

      if (html5QrCodeRef.current) {
        try {
          await html5QrCodeRef.current.stop();
        } catch (e) {}
        html5QrCodeRef.current = null;
      }

      const devices = await Html5Qrcode.getCameras().catch(() => []);
      setCameras(devices);

      const html5QrCode = new Html5Qrcode('qr-reader');
      html5QrCodeRef.current = html5QrCode;

      const cameraConfig = cameraId
        ? { deviceId: { exact: cameraId } }
        : { facingMode: 'environment' };

      // Responsive qrbox calculator so the scan area is large and non-floppy
      const qrboxFunction = (viewfinderWidth: number, viewfinderHeight: number) => {
        const minEdge = Math.min(viewfinderWidth, viewfinderHeight);
        const qrboxSize = Math.floor(minEdge * 0.85);
        return { width: qrboxSize, height: qrboxSize };
      };

      await html5QrCode.start(
        cameraConfig,
        {
          fps: 24,
          qrbox: qrboxFunction,
          aspectRatio: 1.0,
          disableFlip: false,
        },
        (decodedText) => {
          handleScanSuccess(decodedText);
        },
        () => {}
      );

      setScannerActive(true);
      if (cameraId) setSelectedCameraId(cameraId);

      // Check Torch support
      try {
        const track = (html5QrCode as any).getRunningTrackCameraCapabilities?.();
        if (track && track.torchFeature?.().isSupported?.()) {
          setTorchSupported(true);
        }
      } catch (e) {}
    } catch (err: any) {
      console.error('Camera activation error:', err);
      setScanError('Unable to access camera. Please allow camera permissions or enter token below.');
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
    setTorchOn(false);
    setTorchSupported(false);
  };

  // Toggle Torch / Flashlight
  const toggleTorch = async () => {
    if (!html5QrCodeRef.current) return;
    try {
      const nextTorch = !torchOn;
      await (html5QrCodeRef.current as any).applyVideoConstraints({
        advanced: [{ torch: nextTorch }],
      });
      setTorchOn(nextTorch);
    } catch (e) {
      console.error('Torch toggle failed', e);
    }
  };

  // Confirm Mark Attendance
  const handleConfirmMark = async () => {
    setIsModalOpen(false);
    setScannedParticipant(null);
  };

  // Reject Button
  const handleRejectScan = async () => {
    setIsModalOpen(false);
    if (scannedParticipant && pendingQrToken) {
      try {
        await fetch(`/api/participants/${scannedParticipant.id}`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ attendanceStatus: 'UNMARKED' }),
        });
      } catch (e) {}
    }
    setScannedParticipant(null);
  };

  // Manual Token Form Submit
  const handleManualSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (manualTokenInput.trim()) {
      handleScanSuccess(manualTokenInput.trim());
      setManualTokenInput('');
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
        <div className="max-w-xl mx-auto flex items-center justify-between">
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
                Gate QR Scanner
              </div>
            </div>
          </div>

          {/* Quick Lock / Logout */}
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

      {/* Main Scanner Section */}
      <main className="flex-1 max-w-xl w-full mx-auto px-4 py-3 sm:py-5 flex flex-col justify-center space-y-4">
        {/* Status Badge */}
        <div className="text-center space-y-1">
          <div className="inline-flex items-center space-x-2 px-3 py-1 rounded-full bg-[#1565C0]/15 border border-[#1565C0]/30 text-[#90CAF9] text-[11px] font-semibold uppercase tracking-wider">
            <FontAwesomeIcon icon={faShieldHalved} className="h-3 w-3 text-[#2196F3]" />
            <span>Simultaneous Volunteer Scanner</span>
          </div>
          <h1 className="text-xl sm:text-2xl font-extrabold text-white tracking-tight">
            Live QR Attendance Scanner
          </h1>
          <p className="text-xs text-slate-400">
            Point rear camera at delegate pass for instant check-in.
          </p>
        </div>

        {/* Big Camera Scanner Viewfinder Card */}
        <div className="glass-card rounded-3xl p-3 sm:p-5 shadow-2xl border border-white/10 relative space-y-3">
          {/* Viewport Frame - Generous & Responsive */}
          <div className="relative w-full aspect-square max-w-[540px] mx-auto rounded-2xl sm:rounded-3xl overflow-hidden bg-[#050E1A] border-2 border-[#1565C0]/50 flex items-center justify-center shadow-2xl">
            {/* HTML5 QR Code Container */}
            <div id="qr-reader" className="w-full h-full object-cover" />

            {/* Futuristic Corner Targeting Reticles */}
            <div className="absolute top-3 sm:top-4 left-3 sm:left-4 w-9 sm:w-12 h-9 sm:h-12 border-t-4 border-l-4 border-[#2196F3] rounded-tl-xl pointer-events-none z-20" />
            <div className="absolute top-3 sm:top-4 right-3 sm:right-4 w-9 sm:w-12 h-9 sm:h-12 border-t-4 border-r-4 border-[#2196F3] rounded-tr-xl pointer-events-none z-20" />
            <div className="absolute bottom-3 sm:bottom-4 left-3 sm:left-4 w-9 sm:w-12 h-9 sm:h-12 border-b-4 border-l-4 border-[#2196F3] rounded-bl-xl pointer-events-none z-20" />
            <div className="absolute bottom-3 sm:bottom-4 right-3 sm:right-4 w-9 sm:w-12 h-9 sm:h-12 border-b-4 border-r-4 border-[#2196F3] rounded-br-xl pointer-events-none z-20" />

            {/* Active Scanning Laser Line */}
            {scannerActive && <div className="scanner-laser" />}

            {/* Offline View */}
            {!scannerActive && (
              <div className="absolute inset-0 flex flex-col items-center justify-center p-6 text-center space-y-4 bg-gradient-to-b from-[#0A1628]/95 to-[#050E1A]/95 z-20">
                <div className="w-20 h-20 rounded-3xl bg-[#1565C0]/15 border border-[#1565C0]/30 flex items-center justify-center text-[#2196F3] shadow-lg shadow-[#1565C0]/20">
                  <FontAwesomeIcon icon={faCamera} className="h-9 w-9" />
                </div>
                <div className="space-y-1">
                  <h3 className="text-base font-bold text-white">Camera Viewfinder Ready</h3>
                  <p className="text-xs text-slate-400 max-w-xs">
                    Tap the button below to turn on the camera and start scanning.
                  </p>
                </div>
                <button
                  onClick={() => startScanner()}
                  className="btn-shimmer-orange px-8 py-3.5 rounded-xl text-white font-bold text-sm shadow-xl shadow-[#E65100]/30 transition-all duration-200 active:scale-95 flex items-center space-x-2"
                >
                  <FontAwesomeIcon icon={faCamera} className="h-4 w-4" />
                  <span>Start Camera Scanner</span>
                </button>
              </div>
            )}
          </div>

          {/* Scanner Controls while camera active */}
          {scannerActive && (
            <div className="flex items-center justify-center gap-2.5 pt-1">
              <button
                onClick={stopScanner}
                className="px-4 py-2 rounded-xl bg-slate-800/90 hover:bg-slate-700 text-slate-200 font-semibold text-xs border border-white/10 transition-all flex items-center space-x-1.5"
              >
                <FontAwesomeIcon icon={faTimes} className="h-3.5 w-3.5 text-rose-400" />
                <span>Stop</span>
              </button>

              {cameras.length > 1 && (
                <button
                  onClick={() => {
                    const currentIndex = cameras.findIndex((c) => c.id === selectedCameraId);
                    const nextCamera = cameras[(currentIndex + 1) % cameras.length];
                    if (nextCamera) startScanner(nextCamera.id);
                  }}
                  className="px-3.5 py-2 rounded-xl bg-[#1565C0]/20 hover:bg-[#1565C0]/30 text-[#90CAF9] font-semibold text-xs border border-[#1565C0]/30 transition-all flex items-center space-x-1.5"
                >
                  <FontAwesomeIcon icon={faRotate} className="h-3.5 w-3.5" />
                  <span>Flip</span>
                </button>
              )}

              {torchSupported && (
                <button
                  onClick={toggleTorch}
                  className={`px-3.5 py-2 rounded-xl font-semibold text-xs border transition-all flex items-center space-x-1.5 ${
                    torchOn
                      ? 'bg-[#FF9800] text-slate-950 border-[#FF9800]'
                      : 'bg-white/10 hover:bg-white/15 text-slate-200 border-white/15'
                  }`}
                >
                  <FontAwesomeIcon icon={faLightbulb} className="h-3.5 w-3.5" />
                  <span>{torchOn ? 'Torch On' : 'Torch'}</span>
                </button>
              )}
            </div>
          )}

          {/* Error Message */}
          {scanError && (
            <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-400 text-xs font-semibold flex items-center justify-center space-x-2 animate-shake">
              <FontAwesomeIcon icon={faExclamationTriangle} className="h-4 w-4 flex-shrink-0" />
              <span>{scanError}</span>
            </div>
          )}
        </div>

        {/* Manual Pass Token Input Card */}
        <div className="glass-card rounded-2xl p-3.5 border border-white/10 space-y-2">
          <div className="flex items-center justify-between text-xs font-semibold text-slate-300">
            <span className="flex items-center space-x-1.5">
              <FontAwesomeIcon icon={faKeyboard} className="h-3.5 w-3.5 text-[#FF9800]" />
              <span>Manual Pass Token Input</span>
            </span>
            <span className="text-[10px] text-slate-400">Fallback option</span>
          </div>

          <form onSubmit={handleManualSubmit} className="flex gap-2">
            <input
              type="text"
              placeholder="Paste or type QR Pass Token..."
              value={manualTokenInput}
              onChange={(e) => setManualTokenInput(e.target.value)}
              className="flex-1 rounded-xl bg-[#050E1A] border border-white/15 px-3 py-2 text-xs text-white placeholder-slate-500 focus:border-[#2196F3] focus:ring-1 focus:ring-[#2196F3] font-mono"
            />
            <button
              type="submit"
              disabled={isProcessing}
              className="px-4 py-2 rounded-xl bg-[#1565C0] hover:bg-[#1976D2] text-white font-bold text-xs shadow-md transition-all active:scale-95 disabled:opacity-50"
            >
              {isProcessing ? 'Checking...' : 'Check Pass'}
            </button>
          </form>
        </div>
      </main>

      {/* Bottom Navigation Buttons (Generate QR & Participants) */}
      <footer className="sticky bottom-0 z-30 w-full bg-[#0A1628]/95 backdrop-blur-md border-t border-white/10 p-3 sm:p-4">
        <div className="max-w-xl mx-auto grid grid-cols-2 gap-3">
          {/* Button 1: Generate QR */}
          <Link
            href="/generate"
            className="flex items-center justify-center space-x-2 py-3 px-4 rounded-2xl bg-gradient-to-r from-[#E65100] to-[#FF6B35] hover:opacity-95 text-white font-bold text-xs sm:text-sm shadow-lg shadow-[#E65100]/25 transition-all duration-150 active:scale-[0.98]"
          >
            <FontAwesomeIcon icon={faTicket} className="h-4 w-4" />
            <span>Generate QR</span>
          </Link>

          {/* Button 2: Participants */}
          <Link
            href="/participants"
            className="flex items-center justify-center space-x-2 py-3 px-4 rounded-2xl bg-gradient-to-r from-[#1565C0] to-[#2196F3] hover:opacity-95 text-white font-bold text-xs sm:text-sm shadow-lg shadow-[#1565C0]/25 transition-all duration-150 active:scale-[0.98]"
          >
            <FontAwesomeIcon icon={faUsers} className="h-4 w-4" />
            <span>Participants</span>
          </Link>
        </div>
      </footer>

      {/* Scan Result Modal Popup (3-second auto-marking with Reject & Scan Next) */}
      <ScanResultModal
        isOpen={isModalOpen}
        participant={scannedParticipant}
        status={scanStatus}
        message={modalMessage}
        onConfirmMark={handleConfirmMark}
        onReject={handleRejectScan}
      />
    </div>
  );
}
