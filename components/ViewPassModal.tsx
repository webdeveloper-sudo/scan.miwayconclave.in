'use client';

import { useEffect, useRef, useState } from 'react';
import { ParticipantData } from '@/lib/db';
import { generateQrDataUrl, drawPassCardOnCanvas, formatDownloadFilename } from '@/lib/qr-generator';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faDownload, faXmark, faCheck, faQrcode } from '@fortawesome/free-solid-svg-icons';

interface ViewPassModalProps {
  isOpen: boolean;
  participant: ParticipantData | null;
  onClose: () => void;
}

export default function ViewPassModal({ isOpen, participant, onClose }: ViewPassModalProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [qrUrl, setQrUrl] = useState<string>('');
  const [downloaded, setDownloaded] = useState<boolean>(false);

  useEffect(() => {
    async function preparePass() {
      if (!participant || !participant.qrToken) return;
      try {
        const dataUrl = await generateQrDataUrl(participant.qrToken);
        setQrUrl(dataUrl);

        if (canvasRef.current) {
          await drawPassCardOnCanvas(canvasRef.current, participant, dataUrl);
        }
      } catch (err) {
        console.error('Failed to prepare pass preview:', err);
      }
    }

    if (isOpen && participant) {
      preparePass();
    }
  }, [isOpen, participant]);

  if (!isOpen || !participant) return null;

  const handleDownload = () => {
    if (!canvasRef.current) return;
    const filename = formatDownloadFilename(participant.name, participant.mobile);

    const imageURI = canvasRef.current.toDataURL('image/png');
    const link = document.createElement('a');
    link.download = filename;
    link.href = imageURI;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);

    setDownloaded(true);
    setTimeout(() => setDownloaded(false), 3000);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 backdrop-blur-md p-4 overflow-y-auto">
      <div className="relative w-full max-w-md rounded-3xl glass-card border border-white/20 p-6 shadow-2xl space-y-5">
        {/* Close Button */}
        <button
          onClick={onClose}
          className="absolute top-4 right-4 p-2 rounded-xl text-slate-400 hover:text-white hover:bg-white/10 transition-colors"
        >
          <FontAwesomeIcon icon={faXmark} className="h-5 w-5" />
        </button>

        {/* Hidden Canvas */}
        <canvas ref={canvasRef} className="hidden" />

        <div className="text-center space-y-1 pt-1">
          <div className="inline-flex items-center space-x-2 px-3 py-1 rounded-full bg-[#1565C0]/15 border border-[#1565C0]/30 text-[#90CAF9] text-[11px] font-semibold uppercase">
            <FontAwesomeIcon icon={faQrcode} className="h-3 w-3" />
            <span>Saved QR Pass</span>
          </div>
          <h3 className="text-xl font-extrabold text-white">{participant.name}</h3>
          <p className="text-xs font-mono text-[#90CAF9]">{participant.mobile}</p>
        </div>

        {/* QR Preview Box */}
        <div className="p-5 rounded-2xl bg-[#050E1A] border border-white/10 text-center space-y-3.5 shadow-inner">
          <div className="inline-block p-3.5 rounded-2xl bg-white shadow-2xl">
            {qrUrl ? (
              <img src={qrUrl} alt="Participant Saved QR" className="w-48 h-48 sm:w-52 sm:h-52 object-contain" />
            ) : (
              <div className="w-48 h-48 sm:w-52 sm:h-52 flex items-center justify-center text-slate-400 animate-pulse">
                Loading QR Pass...
              </div>
            )}
          </div>

          <div className="space-y-1">
            {participant.organization && (
              <p className="text-xs font-medium text-slate-300">
                {participant.designation ? `${participant.designation} • ` : ''}
                {participant.organization}
              </p>
            )}
            <p className="text-[11px] text-slate-400 font-mono pt-0.5">
              PASS TOKEN: <span className="text-[#FF9800]">{participant.qrToken}</span>
            </p>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="space-y-2">
          <button
            onClick={handleDownload}
            className={`w-full flex items-center justify-center space-x-2 py-3 px-6 rounded-xl font-bold text-white text-xs sm:text-sm shadow-lg transition-all ${
              downloaded
                ? 'bg-[#2E7D32] hover:bg-[#388E3C]'
                : 'bg-gradient-to-r from-[#1565C0] to-[#2196F3] hover:opacity-95 shadow-[#1565C0]/30'
            }`}
          >
            <FontAwesomeIcon icon={downloaded ? faCheck : faDownload} className="h-4 w-4" />
            <span>{downloaded ? 'Pass Downloaded!' : 'Download QR Pass'}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
