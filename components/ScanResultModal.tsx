'use client';

import { useEffect, useState, useRef } from 'react';
import { ParticipantData } from '@/lib/db';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import {
  faCheckCircle,
  faExclamationTriangle,
  faXmark,
  faArrowRight,
  faClock,
} from '@fortawesome/free-solid-svg-icons';

interface ScanResultModalProps {
  isOpen: boolean;
  participant: ParticipantData | null;
  status: 'MARKED' | 'ALREADY_MARKED' | 'INVALID' | null;
  message?: string;
  onConfirmMark: () => void;
  onReject: () => void;
}

export default function ScanResultModal({
  isOpen,
  participant,
  status,
  message,
  onConfirmMark,
  onReject,
}: ScanResultModalProps) {
  const [timeLeft, setTimeLeft] = useState<number>(3); // 3-second countdown
  const timerRef = useRef<NodeJS.Timeout | null>(null);
  const actionTakenRef = useRef<boolean>(false);

  useEffect(() => {
    if (!isOpen || !participant) {
      setTimeLeft(3);
      actionTakenRef.current = false;
      if (timerRef.current) clearInterval(timerRef.current);
      return;
    }

    actionTakenRef.current = false;
    setTimeLeft(3);

    // 1-second interval timer decrement
    const interval = setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          clearInterval(interval);
          if (!actionTakenRef.current) {
            actionTakenRef.current = true;
            onConfirmMark(); // Auto 3-second completion marks attendance
          }
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    timerRef.current = interval;

    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [isOpen, participant]);

  if (!isOpen || !participant) return null;

  const handleScanNext = () => {
    if (actionTakenRef.current) return;
    actionTakenRef.current = true;
    if (timerRef.current) clearInterval(timerRef.current);
    onConfirmMark();
  };

  const handleReject = () => {
    if (actionTakenRef.current) return;
    actionTakenRef.current = true;
    if (timerRef.current) clearInterval(timerRef.current);
    onReject();
  };

  const isAlreadyMarked = status === 'ALREADY_MARKED';

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 backdrop-blur-md p-4 animate-in fade-in duration-150">
      <div className="w-full max-w-md overflow-hidden rounded-3xl glass-card border border-white/20 shadow-2xl">
        {/* Animated Countdown Progress Bar */}
        <div className="h-1.5 w-full bg-slate-900 overflow-hidden">
          <div
            className="h-full bg-gradient-to-r from-[#2E7D32] via-[#2196F3] to-[#E65100] transition-all duration-1000 ease-linear"
            style={{ width: `${(timeLeft / 3) * 100}%` }}
          />
        </div>

        <div className="p-6 space-y-5 text-center">
          {/* Header Status Badge */}
          <div
            className={`inline-flex items-center space-x-2 px-4 py-1.5 rounded-full text-xs font-bold ${
              isAlreadyMarked
                ? 'bg-[#E65100]/20 text-[#FF9800] border border-[#E65100]/40'
                : 'bg-[#2E7D32]/20 text-[#4CAF50] border border-[#2E7D32]/40'
            }`}
          >
            <FontAwesomeIcon
              icon={isAlreadyMarked ? faExclamationTriangle : faCheckCircle}
              className="h-4 w-4"
            />
            <span>{isAlreadyMarked ? 'Already Checked In' : 'Attendance Verified'}</span>
          </div>

          {/* Participant Information Display */}
          <div className="space-y-1.5">
            <h2 className="text-2xl font-extrabold text-white tracking-tight">
              {participant.name}
            </h2>
            <p className="text-base font-mono font-medium text-[#90CAF9]">{participant.mobile}</p>
            {participant.organization && (
              <p className="text-xs font-semibold text-slate-300">
                {participant.designation ? `${participant.designation} • ` : ''}
                {participant.organization}
              </p>
            )}
            {message && <p className="text-xs text-slate-400 pt-1">{message}</p>}
          </div>

          {/* 3-Second Auto-close Indicator */}
          <div className="flex items-center justify-center space-x-2 text-xs font-medium text-slate-300 bg-[#050E1A] py-2 rounded-xl border border-white/10">
            <FontAwesomeIcon icon={faClock} className="h-3.5 w-3.5 text-[#FF9800] animate-pulse" />
            <span>
              Auto-advancing in <strong className="text-white font-bold">{timeLeft}s</strong>...
            </span>
          </div>

          {/* Action Buttons */}
          <div className="grid grid-cols-2 gap-3 pt-1">
            {/* Reject Button */}
            <button
              onClick={handleReject}
              className="flex items-center justify-center space-x-2 py-3 px-4 rounded-xl border border-rose-500/30 bg-rose-500/15 text-rose-300 hover:bg-rose-500/25 font-bold text-xs sm:text-sm transition-all duration-150 active:scale-[0.98]"
            >
              <FontAwesomeIcon icon={faXmark} className="h-4 w-4" />
              <span>Reject</span>
            </button>

            {/* Scan Next Button */}
            <button
              onClick={handleScanNext}
              className="flex items-center justify-center space-x-2 py-3 px-4 rounded-xl bg-gradient-to-r from-[#2E7D32] via-[#1565C0] to-[#2196F3] hover:opacity-95 text-white font-bold text-xs sm:text-sm shadow-lg shadow-[#1565C0]/30 transition-all duration-150 active:scale-[0.98]"
            >
              <span>Scan Next</span>
              <FontAwesomeIcon icon={faArrowRight} className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
