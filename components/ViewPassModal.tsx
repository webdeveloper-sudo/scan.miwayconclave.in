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
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 backdrop-blur-sm p-4 overflow-y-auto">
      <div className="relative w-full max-w-md rounded-3xl bg-slate-900 border border-slate-800 p-6 shadow-2xl space-y-6">
        {/* Close Button */}
        <button
          onClick={onClose}
          className="absolute top-4 right-4 p-2 rounded-xl text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
        >
          <FontAwesomeIcon icon={faXmark} className="h-5 w-5" />
        </button>

        {/* Hidden Canvas */}
        <canvas ref={canvasRef} className="hidden" />

        <div className="text-center space-y-1 pt-2">
          <div className="inline-flex items-center space-x-2 px-3 py-1 rounded-full bg-indigo-500/10 border border-indigo-500/30 text-indigo-400 text-xs font-semibold uppercase">
            <FontAwesomeIcon icon={faQrcode} className="h-3.5 w-3.5" />
            <span>Saved QR Pass</span>
          </div>
          <h3 className="text-xl font-bold text-white">{participant.name}</h3>
          <p className="text-sm font-mono text-slate-400">{participant.mobile}</p>
        </div>

        {/* QR Preview Box */}
        <div className="p-6 rounded-2xl bg-gradient-to-b from-slate-950 to-slate-900 border border-indigo-500/20 text-center space-y-4 shadow-inner">
          <div className="inline-block p-4 rounded-2xl bg-white shadow-xl">
            {qrUrl ? (
              <img src={qrUrl} alt="Participant Saved QR" className="w-52 h-52 object-contain" />
            ) : (
              <div className="w-52 h-52 flex items-center justify-center text-slate-400 animate-pulse">
                Loading QR Pass...
              </div>
            )}
          </div>

          <div className="space-y-1">
            {participant.organization && (
              <p className="text-sm font-medium text-indigo-300">
                {participant.designation ? `${participant.designation} • ` : ''}
                {participant.organization}
              </p>
            )}
            <p className="text-xs text-slate-400 font-mono pt-1">
              TOKEN: {participant.qrToken}
            </p>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="space-y-3">
          <button
            onClick={handleDownload}
            className={`w-full flex items-center justify-center space-x-2 py-3 px-6 rounded-xl font-semibold text-white shadow-lg transition-all ${
              downloaded
                ? 'bg-emerald-600 hover:bg-emerald-500'
                : 'bg-indigo-600 hover:bg-indigo-500 shadow-indigo-600/30'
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
