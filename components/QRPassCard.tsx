'use client';

import { useEffect, useRef, useState } from 'react';
import { ParticipantData } from '@/lib/db';
import { generateQrDataUrl, drawPassCardOnCanvas, formatDownloadFilename } from '@/lib/qr-generator';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faDownload, faQrcode, faCheck, faShareAlt } from '@fortawesome/free-solid-svg-icons';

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
        console.error('Pass rendering faaaailed:', err);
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
    <div className="flex flex-col items-center justify-center p-6 rounded-2xl bg-slate-900 border border-slate-800 shadow-2xl space-y-6 max-w-md w-full mx-auto">
      {/* Header */}
      <div className="text-center space-y-1">
        <div className="inline-flex items-center space-x-2 px-3 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 text-xs font-semibold uppercase tracking-wider">
          <FontAwesomeIcon icon={faCheck} className="h-3 w-3" />
          <span>Pass Persisted & Ready</span>
        </div>
        <h3 className="text-xl font-bold text-white">{participant.name}</h3>
        <p className="text-sm text-slate-400">{participant.mobile}</p>
      </div>

      {/* Hidden high-res canvas for rendering export PNG */}
      <canvas ref={canvasRef} className="hidden" />

      {/* Visual Interactive Pass Card Preview */}
      <div className="relative group w-full overflow-hidden rounded-2xl bg-gradient-to-b from-slate-950 via-slate-900 to-indigo-950 border border-indigo-500/30 p-6 shadow-inner space-y-5 text-center">
        {/* Pass Top Accent Line */}
        <div className="absolute top-0 left-0 right-0 h-1.5 bg-gradient-to-r from-indigo-500 via-purple-500 to-pink-500" />

        <div className="text-xs uppercase tracking-widest font-semibold text-slate-400">
          Official Access QR Code
        </div>

        {/* QR Code Container */}
        <div className="inline-block p-4 rounded-2xl bg-white shadow-xl">
          {qrUrl ? (
            <img src={qrUrl} alt="Participant QR Code" className="w-56 h-56 object-contain" />
          ) : (
            <div className="w-56 h-56 flex items-center justify-center text-slate-400 animate-pulse">
              <FontAwesomeIcon icon={faQrcode} className="h-12 w-12" />
            </div>
          )}
        </div>

        {/* Participant Text Info */}
        <div className="space-y-1 text-slate-200">
          {participant.organization && (
            <p className="text-sm font-medium text-indigo-300">
              {participant.designation ? `${participant.designation} • ` : ''}
              {participant.organization}
            </p>
          )}
          {participant.email && <p className="text-xs text-slate-400">{participant.email}</p>}
          <div className="pt-2">
            <span className="inline-block font-mono text-[11px] px-3 py-1 rounded-md bg-slate-800 text-indigo-300 border border-slate-700">
              {participant.qrToken}
            </span>
          </div>
        </div>
      </div>

      {/* Download Action Button */}
      <button
        onClick={handleDownload}
        disabled={isRendering}
        className={`w-full flex items-center justify-center space-x-2 py-3.5 px-6 rounded-xl font-semibold text-white shadow-lg transition-all duration-200 ${
          downloaded
            ? 'bg-emerald-600 hover:bg-emerald-500 shadow-emerald-600/30'
            : 'bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-500 hover:to-purple-500 shadow-indigo-600/30 active:scale-[0.98]'
        }`}
      >
        <FontAwesomeIcon icon={downloaded ? faCheck : faDownload} className="h-4 w-4" />
        <span>{downloaded ? 'Saved & Downloaded!' : 'Save & Download'}</span>
      </button>
      <p className="text-[11px] text-slate-500 text-center">
        File name: <span className="font-mono text-slate-400">{formatDownloadFilename(participant.name, participant.mobile)}</span>
      </p>
    </div>
  );
}
