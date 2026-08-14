'use client';

import { useEffect, useState, useRef } from 'react';
import { ParticipantData } from '@/lib/db';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import {
  faCheckCircle,
  faExclamationTriangle,
  faUserCheck,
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
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 backdrop-blur-sm p-4">
      <div className="w-full max-w-md overflow-hidden rounded-3xl bg-slate-900 border border-slate-800 shadow-2xl animate-in fade-in zoom-in duration-200">
        {/* Animated Countdown Progress Bar */}
        <div className="h-1.5 w-full bg-slate-800 overflow-hidden">
          <div
            className="h-full bg-gradient-to-r from-emerald-500 to-indigo-500 transition-all duration-1000 ease-linear"
            style={{ width: `${(timeLeft / 3) * 100}%` }}
          />
        </div>

        <div className="p-6 space-y-6 text-center">
          {/* Header Status Badge */}
          <div className="inline-flex items-center space-x-2 px-4 py-1.5 rounded-full bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 font-bold text-sm">
            <FontAwesomeIcon
              icon={isAlreadyMarked ? faExclamationTriangle : faCheckCircle}
              className={`h-4 w-4 ${isAlreadyMarked ? 'text-amber-400' : 'text-emerald-400'}`}
            />
            <span>{isAlreadyMarked ? 'Already Checked-In' : 'Passed / Registered'}</span>
          </div>

          {/* Participant Information Display */}
          <div className="space-y-2">
            <h2 className="text-2xl font-bold text-white tracking-tight">{participant.name}</h2>
            <p className="text-lg font-mono font-medium text-slate-300">{participant.mobile}</p>
            {participant.organization && (
              <p className="text-sm font-semibold text-indigo-400">{participant.organization}</p>
            )}
            {message && <p className="text-xs text-slate-400 pt-1">{message}</p>}
          </div>

          {/* 3-Second Auto-close Indicator */}
          <div className="flex items-center justify-center space-x-2 text-xs font-medium text-slate-400 bg-slate-950/50 py-2 rounded-xl border border-slate-800">
            <FontAwesomeIcon icon={faClock} className="h-3.5 w-3.5 text-indigo-400 animate-pulse" />
            <span>
              Auto-marking attendance in <strong className="text-white">{timeLeft}s</strong>...
            </span>
          </div>

          {/* Action Buttons */}
          <div className="grid grid-cols-2 gap-4 pt-2">
            {/* Reject Button */}
            <button
              onClick={handleReject}
              className="flex items-center justify-center space-x-2 py-3 px-4 rounded-xl border border-rose-500/30 bg-rose-500/10 text-rose-400 hover:bg-rose-500/20 font-semibold text-sm transition-all duration-150 active:scale-[0.98]"
            >
              <FontAwesomeIcon icon={faXmark} className="h-4 w-4" />
              <span>Reject</span>
            </button>

            {/* Scan Next Button */}
            <button
              onClick={handleScanNext}
              className="flex items-center justify-center space-x-2 py-3 px-4 rounded-xl bg-gradient-to-r from-emerald-600 to-indigo-600 hover:from-emerald-500 hover:to-indigo-500 text-white font-semibold text-sm shadow-lg shadow-emerald-600/25 transition-all duration-150 active:scale-[0.98]"
            >
              <span>Scan Next</span>
              <FontAwesomeIcon icon={faArrowRight} className="h-4 w-4" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
