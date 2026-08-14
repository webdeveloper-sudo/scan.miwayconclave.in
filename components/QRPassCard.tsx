'use client';

import { useEffect, useRef, useState } from 'react';
import { ParticipantData } from '@/lib/db';
import { generateQrDataUrl, drawPassCardOnCanvas, formatDownloadFilename } from '@/lib/qr-generator';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faDownload, faQrcode, faCheck, faShieldHalved } from '@fortawesome/free-solid-svg-icons';

interface QRPassCardProps {
  participant: ParticipantData;
}

export default function QRPassCard({ participant }: QRPassCardProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [qrUrl, setQrUrl] = useState<string>('');
  const [isRendering, setIsRendering] = useState<boolean>(true);
  const [downloaded, setDownloaded] = useState<boolean>(false);

  useEffect(() => {
    async function preparePass() {
      if (!participant.qrToken) return;
      try {
        setIsRendering(true);
        const dataUrl = await generateQrDataUrl(participant.qrToken);
        setQrUrl(dataUrl);

        if (canvasRef.current) {
          await drawPassCardOnCanvas(canvasRef.current, participant, dataUrl);
        }
      } catch (err) {
        console.error('Pass rendering failed:', err);
      } finally {
        setIsRendering(false);
      }
    }

    preparePass();
  }, [participant]);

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
    <div className="flex flex-col items-center justify-center p-5 sm:p-6 rounded-3xl glass-card border border-white/10 shadow-2xl space-y-5 max-w-md w-full mx-auto">
      {/* Header */}
      <div className="text-center space-y-1">
        <div className="inline-flex items-center space-x-2 px-3 py-1 rounded-full bg-[#2E7D32]/15 border border-[#2E7D32]/30 text-[#4CAF50] text-xs font-semibold uppercase tracking-wider">
          <FontAwesomeIcon icon={faShieldHalved} className="h-3 w-3" />
          <span>Pass Persisted in System</span>
        </div>
        <h3 className="text-xl font-extrabold text-white">{participant.name}</h3>
        <p className="text-xs font-mono text-[#90CAF9]">{participant.mobile}</p>
      </div>

      {/* Hidden high-res canvas for rendering export PNG */}
      <canvas ref={canvasRef} className="hidden" />

      {/* Visual Interactive Pass Card Preview */}
      <div className="relative group w-full overflow-hidden rounded-2xl bg-gradient-to-b from-[#050E1A] via-[#0A1929] to-[#050E1A] border border-[#2196F3]/30 p-5 shadow-inner space-y-4 text-center">
        {/* Pass Top Accent Line */}
        <div className="absolute top-0 left-0 right-0 h-1.5 bg-gradient-to-r from-[#1565C0] via-[#2196F3] to-[#E65100]" />

        <div className="text-[11px] uppercase tracking-widest font-bold text-[#FF9800]">
          MIWAY Conclave 2026 Pass
        </div>

        {/* QR Code Container */}
        <div className="inline-block p-3.5 rounded-2xl bg-white shadow-2xl">
          {qrUrl ? (
            <img src={qrUrl} alt="Participant QR Code" className="w-48 h-48 sm:w-52 sm:h-52 object-contain" />
          ) : (
            <div className="w-48 h-48 sm:w-52 sm:h-52 flex items-center justify-center text-slate-400 animate-pulse">
              <FontAwesomeIcon icon={faQrcode} className="h-12 w-12 text-slate-300" />
            </div>
          )}
        </div>

        {/* Participant Text Info */}
        <div className="space-y-1 text-slate-200">
          {participant.organization && (
            <p className="text-xs font-medium text-slate-300">
              {participant.designation ? `${participant.designation} • ` : ''}
              {participant.organization}
            </p>
          )}
          {participant.email && <p className="text-[11px] text-slate-400">{participant.email}</p>}
          <div className="pt-1">
            <span className="inline-block font-mono text-[11px] px-3 py-0.5 rounded-md bg-[#1565C0]/20 text-[#90CAF9] border border-[#1565C0]/30 font-bold">
              {participant.qrToken}
            </span>
          </div>
        </div>
      </div>

      {/* Download Action Button */}
      <button
        onClick={handleDownload}
        disabled={isRendering}
        className={`w-full flex items-center justify-center space-x-2 py-3 px-6 rounded-xl font-bold text-white text-xs sm:text-sm shadow-lg transition-all duration-150 active:scale-[0.98] ${
          downloaded
            ? 'bg-[#2E7D32] hover:bg-[#388E3C] shadow-[#2E7D32]/30'
            : 'bg-gradient-to-r from-[#E65100] via-[#FF6B35] to-[#1565C0] hover:opacity-95 shadow-[#E65100]/25'
        }`}
      >
        <FontAwesomeIcon icon={downloaded ? faCheck : faDownload} className="h-4 w-4" />
        <span>{downloaded ? 'Pass Downloaded!' : 'Download Official Pass Badge'}</span>
      </button>
      <p className="text-[10px] text-slate-400 text-center">
        Saved as: <span className="font-mono text-slate-300">{formatDownloadFilename(participant.name, participant.mobile)}</span>
      </p>
    </div>
  );
}
