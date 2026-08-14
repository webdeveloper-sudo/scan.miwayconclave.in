'use client';

import { useState, useEffect, useCallback } from 'react';
import Link from 'next/link';
import ViewPassModal from '@/components/ViewPassModal';
import DeleteConfirmModal from '@/components/DeleteConfirmModal';
import { ParticipantData } from '@/lib/db';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import {
  faSearch,
  faFileCsv,
  faEye,
  faCheckCircle,
  faXmarkCircle,
  faTrash,
  faSync,
  faUsers,
  faUserCheck,
  faUserClock,
  faPaste,
  faCamera,
  faTicket,
  faPowerOff,
  faChevronLeft,
  faChevronRight,
  faAngleDoubleLeft,
  faAngleDoubleRight,
} from '@fortawesome/free-solid-svg-icons';

export default function ParticipantsPage() {
  const [participants, setParticipants] = useState<ParticipantData[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [debouncedQuery, setDebouncedQuery] = useState<string>('');
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'MARKED' | 'UNMARKED'>('ALL');

  // Pagination state (50 per page)
  const [currentPage, setCurrentPage] = useState<number>(1);
  const [totalPages, setTotalPages] = useState<number>(1);
  const [totalCount, setTotalCount] = useState<number>(0);
  const PAGE_SIZE = 50;

  // Stats
  const [stats, setStats] = useState({
    totalCount: 0,
    markedCount: 0,
    unmarkedCount: 0,
    attendanceRate: 0,
  });

  // Modals state
  const [selectedPassParticipant, setSelectedPassParticipant] = useState<ParticipantData | null>(null);
  const [isPassModalOpen, setIsPassModalOpen] = useState<boolean>(false);

  const [selectedDeleteParticipant, setSelectedDeleteParticipant] = useState<ParticipantData | null>(null);
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState<boolean>(false);
  const [isDeleting, setIsDeleting] = useState<boolean>(false);

  // Bulk Import Modal State
  const [isBulkImportOpen, setIsBulkImportOpen] = useState<boolean>(false);
  const [bulkText, setBulkText] = useState<string>('');
  const [isImporting, setIsImporting] = useState<boolean>(false);
  const [importStatus, setImportStatus] = useState<string>('');

  // Live Sync Modal State
  const [isSyncModalOpen, setIsSyncModalOpen] = useState<boolean>(false);
  const [isSyncing, setIsSyncing] = useState<boolean>(false);
  const [syncStatus, setSyncStatus] = useState<{ success: boolean; message: string } | null>(null);

  // Debounce search query by 250ms for instant feel without extra requests
  useEffect(() => {
    const handler = setTimeout(() => {
      setDebouncedQuery(searchQuery);
      setCurrentPage(1); // Reset to page 1 on new search
    }, 250);
    return () => clearTimeout(handler);
  }, [searchQuery]);

  const fetchParticipants = useCallback(async (pageToFetch = currentPage) => {
    try {
      setLoading(true);
      const params = new URLSearchParams();
      params.append('page', pageToFetch.toString());
      params.append('limit', PAGE_SIZE.toString());
      if (debouncedQuery) params.append('q', debouncedQuery);
      if (statusFilter !== 'ALL') params.append('status', statusFilter);

      const res = await fetch(`/api/participants?${params.toString()}`);
      const data = await res.json();

      if (data.success) {
        setParticipants(data.data || []);
        setTotalCount(data.total || 0);
        setTotalPages(data.totalPages || 1);
        if (data.stats) {
          setStats(data.stats);
        }
      }
    } catch (err) {
      console.error('Failed to fetch participants:', err);
    } finally {
      setLoading(false);
    }
  }, [currentPage, debouncedQuery, statusFilter]);

  useEffect(() => {
    fetchParticipants(currentPage);
  }, [currentPage, debouncedQuery, statusFilter, fetchParticipants]);

  const handleSyncGoogleSheet = async () => {
    try {
      setIsSyncing(true);
      setSyncStatus(null);
      const res = await fetch('/api/sheets/sync', { method: 'POST' });
      const data = await res.json();

      setSyncStatus({ success: data.success, message: data.message });

      if (data.success) {
        fetchParticipants(1);
      }
    } catch (err: any) {
      setSyncStatus({
        success: false,
        message: err.message || 'An error occurred during sheet synchronization.',
      });
    } finally {
      setIsSyncing(false);
    }
  };

  // Optimistic Toggle Attendance
  const handleToggleAttendance = async (participant: ParticipantData) => {
    const newStatus = participant.attendanceStatus === 'MARKED' ? 'UNMARKED' : 'MARKED';
    const nowIso = new Date().toISOString();

    // Instant optimistic update
    setParticipants((prev) =>
      prev.map((p) =>
        p.id === participant.id || p.mobile === participant.mobile
          ? {
              ...p,
              attendanceStatus: newStatus,
              attendanceTimestamp: newStatus === 'MARKED' ? nowIso : null,
            }
          : p
      )
    );

    // Optimistically update stats counters
    setStats((prev) => {
      const isMarking = newStatus === 'MARKED';
      const newMarked = isMarking ? prev.markedCount + 1 : Math.max(0, prev.markedCount - 1);
      const newUnmarked = isMarking ? Math.max(0, prev.unmarkedCount - 1) : prev.unmarkedCount + 1;
      const newRate = prev.totalCount > 0 ? Math.round((newMarked / prev.totalCount) * 100) : 0;
      return {
        ...prev,
        markedCount: newMarked,
        unmarkedCount: newUnmarked,
        attendanceRate: newRate,
      };
    });

    try {
      const res = await fetch(`/api/participants/${participant.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ attendanceStatus: newStatus }),
      });

      const data = await res.json();
      if (!res.ok || !data.success) {
        // Fallback re-fetch if server rejected
        fetchParticipants(currentPage);
      }
    } catch (err) {
      console.error('Failed to toggle attendance:', err);
      fetchParticipants(currentPage);
    }
  };

  // Delete Participant
  const handleConfirmDelete = async () => {
    if (!selectedDeleteParticipant) return;
    try {
      setIsDeleting(true);
      const res = await fetch(`/api/participants/${selectedDeleteParticipant.id}`, {
        method: 'DELETE',
      });
      const data = await res.json();
      if (data.success) {
        setIsDeleteModalOpen(false);
        setSelectedDeleteParticipant(null);
        fetchParticipants(currentPage);
      }
    } catch (err) {
      console.error('Failed to delete participant:', err);
    } finally {
      setIsDeleting(false);
    }
  };

  // Bulk Import Action
  const handleBulkImport = async () => {
    if (!bulkText.trim()) return;
    try {
      setIsImporting(true);
      setImportStatus('');
      const res = await fetch('/api/participants', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ rawSheetContent: bulkText }),
      });
      const data = await res.json();
      if (data.success) {
        setImportStatus(data.message);
        setBulkText('');
        fetchParticipants(1);
        setTimeout(() => {
          setIsBulkImportOpen(false);
          setImportStatus('');
        }, 1500);
      } else {
        setImportStatus(data.error || 'Import failed.');
      }
    } catch (err: any) {
      setImportStatus(err.message || 'Import error.');
    } finally {
      setIsImporting(false);
    }
  };

  // Download CSV
  const handleExportCSV = () => {
    window.location.href = '/api/participants/export';
  };

  const handleLogout = () => {
    localStorage.removeItem('miway_conclave_auth_v1');
    document.cookie = 'miway_auth_session=; max-age=0; path=/;';
    window.location.reload();
  };

  // Calculate Range
  const startItem = totalCount === 0 ? 0 : (currentPage - 1) * PAGE_SIZE + 1;
  const endItem = Math.min(currentPage * PAGE_SIZE, totalCount);

  return (
    <div className="min-h-screen bg-[#050E1A] text-slate-100 flex flex-col justify-between">
      {/* Top Header Bar */}
      <header className="sticky top-0 z-30 w-full bg-[#0A1628]/95 backdrop-blur-md border-b border-white/10 px-4 py-2.5">
        <div className="max-w-7xl mx-auto flex items-center justify-between">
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
              <div className="text-[10px] font-semibold text-[#2196F3] uppercase tracking-wider">
                Participants Admin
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

      {/* Main Content */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 py-4 sm:py-6 space-y-5">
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

          {/* Button 2: Generate QR */}
          <Link
            href="/generate"
            className="flex items-center justify-center space-x-2 py-3 px-4 rounded-2xl bg-gradient-to-r from-[#E65100] to-[#FF6B35] hover:opacity-95 text-white font-bold text-xs sm:text-sm shadow-lg shadow-[#E65100]/25 transition-all duration-150 active:scale-[0.98]"
          >
            <FontAwesomeIcon icon={faTicket} className="h-4 w-4" />
            <span>Generate QR</span>
          </Link>
        </div>

        {/* Page Title & Quick Action Toolbar */}
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3 pt-1">
          <div>
            <h1 className="text-xl sm:text-2xl font-extrabold text-white tracking-tight">
              Registered Participants & Attendance
            </h1>
            <p className="text-xs text-slate-400">
              Paginated 50 per page for ultra-fast performance. Live search and attendance controls.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* Bulk Import */}
            <button
              onClick={() => setIsBulkImportOpen(true)}
              className="flex items-center space-x-1.5 px-3 py-2 rounded-xl bg-[#0A1628] border border-white/15 hover:bg-[#0E2038] text-slate-200 text-xs font-semibold transition-all"
            >
              <FontAwesomeIcon icon={faPaste} className="h-3.5 w-3.5 text-[#FF9800]" />
              <span>Import Sheet</span>
            </button>

            {/* Live Sync */}
            <button
              onClick={() => setIsSyncModalOpen(true)}
              className="flex items-center space-x-1.5 px-3 py-2 rounded-xl bg-[#0A1628] border border-white/15 hover:bg-[#0E2038] text-slate-200 text-xs font-semibold transition-all"
            >
              <FontAwesomeIcon
                icon={faSync}
                className={`h-3.5 w-3.5 text-[#2196F3] ${isSyncing ? 'animate-spin' : ''}`}
              />
              <span>Sync Google Sheet</span>
            </button>

            {/* Export CSV */}
            <button
              onClick={handleExportCSV}
              className="flex items-center space-x-1.5 px-3.5 py-2 rounded-xl bg-gradient-to-r from-[#2E7D32] to-[#4CAF50] hover:opacity-95 text-white text-xs font-bold shadow-md shadow-[#2E7D32]/25 transition-all active:scale-[0.98]"
            >
              <FontAwesomeIcon icon={faFileCsv} className="h-3.5 w-3.5" />
              <span>Export CSV</span>
            </button>
          </div>
        </div>

        {/* Overview Stats Cards */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          <div className="glass-card p-3.5 sm:p-4 rounded-2xl border border-white/10 space-y-0.5">
            <div className="flex items-center justify-between text-slate-400">
              <span className="text-[10px] sm:text-[11px] font-semibold uppercase tracking-wider">Total Registered</span>
              <FontAwesomeIcon icon={faUsers} className="h-3.5 w-3.5 text-[#2196F3]" />
            </div>
            <p className="text-xl sm:text-2xl font-extrabold text-white">{stats.totalCount}</p>
          </div>

          <div className="glass-card p-3.5 sm:p-4 rounded-2xl border border-white/10 space-y-0.5">
            <div className="flex items-center justify-between text-slate-400">
              <span className="text-[10px] sm:text-[11px] font-semibold uppercase tracking-wider">Attendance Marked</span>
              <FontAwesomeIcon icon={faUserCheck} className="h-3.5 w-3.5 text-[#4CAF50]" />
            </div>
            <p className="text-xl sm:text-2xl font-extrabold text-[#4CAF50]">{stats.markedCount}</p>
          </div>

          <div className="glass-card p-3.5 sm:p-4 rounded-2xl border border-white/10 space-y-0.5">
            <div className="flex items-center justify-between text-slate-400">
              <span className="text-[10px] sm:text-[11px] font-semibold uppercase tracking-wider">Pending / Unmarked</span>
              <FontAwesomeIcon icon={faUserClock} className="h-3.5 w-3.5 text-[#FF9800]" />
            </div>
            <p className="text-xl sm:text-2xl font-extrabold text-[#FF9800]">{stats.unmarkedCount}</p>
          </div>

          <div className="glass-card p-3.5 sm:p-4 rounded-2xl border border-white/10 space-y-0.5">
            <div className="flex items-center justify-between text-slate-400">
              <span className="text-[10px] sm:text-[11px] font-semibold uppercase tracking-wider">Attendance Rate</span>
              <FontAwesomeIcon icon={faSync} className="h-3.5 w-3.5 text-[#90CAF9]" />
            </div>
            <p className="text-xl sm:text-2xl font-extrabold text-[#90CAF9]">{stats.attendanceRate}%</p>
          </div>
        </div>

        {/* Search Bar & Attendance Filter Pills */}
        <div className="flex flex-col md:flex-row gap-3 justify-between items-center glass-card p-3 sm:p-3.5 rounded-2xl border border-white/10">
          {/* Search Input */}
          <div className="relative w-full md:max-w-md">
            <FontAwesomeIcon
              icon={faSearch}
              className="absolute left-3.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400"
            />
            <input
              type="text"
              placeholder="Search by Name, Mobile, Email, School..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full rounded-xl bg-[#050E1A] border border-white/15 pl-10 pr-4 py-2 text-xs sm:text-sm text-white placeholder-slate-500 focus:border-[#2196F3] focus:ring-1 focus:ring-[#2196F3]"
            />
          </div>

          {/* Filter Pills */}
          <div className="flex items-center space-x-2 w-full md:w-auto overflow-x-auto">
            <button
              onClick={() => {
                setStatusFilter('ALL');
                setCurrentPage(1);
              }}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all ${
                statusFilter === 'ALL'
                  ? 'bg-[#1565C0] text-white shadow-md'
                  : 'bg-[#050E1A] text-slate-400 hover:text-white border border-white/10'
              }`}
            >
              All ({stats.totalCount})
            </button>

            <button
              onClick={() => {
                setStatusFilter('MARKED');
                setCurrentPage(1);
              }}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all ${
                statusFilter === 'MARKED'
                  ? 'bg-[#2E7D32] text-white shadow-md'
                  : 'bg-[#050E1A] text-slate-400 hover:text-white border border-white/10'
              }`}
            >
              Marked ({stats.markedCount})
            </button>

            <button
              onClick={() => {
                setStatusFilter('UNMARKED');
                setCurrentPage(1);
              }}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all ${
                statusFilter === 'UNMARKED'
                  ? 'bg-[#E65100] text-white shadow-md'
                  : 'bg-[#050E1A] text-slate-400 hover:text-white border border-white/10'
              }`}
            >
              Unmarked ({stats.unmarkedCount})
            </button>
          </div>
        </div>

        {/* Participants Table with Fast Pagination */}
        <div className="overflow-hidden rounded-3xl glass-card border border-white/10 shadow-xl">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs sm:text-sm text-slate-300">
              <thead className="bg-[#050E1A]/90 text-[11px] font-bold uppercase tracking-wider text-slate-400 border-b border-white/10">
                <tr>
                  <th className="px-4 sm:px-5 py-3">Participant Details</th>
                  <th className="px-4 sm:px-5 py-3">Organization / Role</th>
                  <th className="px-4 sm:px-5 py-3">Attendance</th>
                  <th className="px-4 sm:px-5 py-3 text-center">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5">
                {loading ? (
                  <tr>
                    <td colSpan={4} className="px-6 py-10 text-center text-slate-400">
                      <div className="flex flex-col items-center space-y-2">
                        <div className="w-8 h-8 rounded-full border-2 border-[#1565C0] border-t-transparent animate-spin" />
                        <span className="text-xs">Loading page {currentPage}...</span>
                      </div>
                    </td>
                  </tr>
                ) : participants.length === 0 ? (
                  <tr>
                    <td colSpan={4} className="px-6 py-10 text-center text-slate-400">
                      No registered participants found matching your criteria.
                    </td>
                  </tr>
                ) : (
                  participants.map((p) => {
                    const isMarked = p.attendanceStatus === 'MARKED';

                    return (
                      <tr key={p.id || p.mobile} className="hover:bg-white/[0.03] transition-colors">
                        {/* Name & Contact */}
                        <td className="px-4 sm:px-5 py-3">
                          <div className="font-bold text-white text-sm">{p.name}</div>
                          <div className="text-xs font-mono text-[#90CAF9]">{p.mobile}</div>
                          {p.email && <div className="text-[11px] text-slate-400 truncate max-w-xs">{p.email}</div>}
                        </td>

                        {/* Org & Role */}
                        <td className="px-4 sm:px-5 py-3">
                          {p.organization ? (
                            <div>
                              <div className="font-medium text-slate-200">{p.organization}</div>
                              {p.designation && (
                                <div className="text-[11px] text-slate-400">{p.designation}</div>
                              )}
                            </div>
                          ) : (
                            <span className="text-xs text-slate-500">—</span>
                          )}
                        </td>

                        {/* Attendance Badge & Timestamp */}
                        <td className="px-4 sm:px-5 py-3">
                          <div className="space-y-1">
                            <span
                              className={`inline-flex items-center space-x-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold ${
                                isMarked
                                  ? 'bg-[#2E7D32]/15 text-[#4CAF50] border border-[#2E7D32]/30'
                                  : 'bg-[#E65100]/15 text-[#FF9800] border border-[#E65100]/30'
                              }`}
                            >
                              <FontAwesomeIcon
                                icon={isMarked ? faCheckCircle : faXmarkCircle}
                                className="h-3 w-3"
                              />
                              <span>{isMarked ? 'Marked' : 'Unmarked'}</span>
                            </span>
                            {isMarked && p.attendanceTimestamp && (
                              <div className="text-[10px] text-slate-400 font-mono">
                                {new Date(p.attendanceTimestamp).toLocaleTimeString([], {
                                  hour: '2-digit',
                                  minute: '2-digit',
                                })}
                              </div>
                            )}
                          </div>
                        </td>

                        {/* Actions */}
                        <td className="px-4 sm:px-5 py-3 text-center">
                          <div className="flex items-center justify-center space-x-1.5">
                            {/* Toggle Attendance */}
                            <button
                              onClick={() => handleToggleAttendance(p)}
                              className={`px-3 py-1 rounded-lg text-xs font-semibold transition-all active:scale-95 ${
                                isMarked
                                  ? 'bg-[#E65100]/15 border border-[#E65100]/30 text-[#FF9800] hover:bg-[#E65100]/25'
                                  : 'bg-[#2E7D32]/15 border border-[#2E7D32]/30 text-[#4CAF50] hover:bg-[#2E7D32]/25'
                              }`}
                            >
                              {isMarked ? 'Unmark' : 'Mark'}
                            </button>

                            {/* View Pass */}
                            <button
                              onClick={() => {
                                setSelectedPassParticipant(p);
                                setIsPassModalOpen(true);
                              }}
                              className="p-1.5 rounded-lg bg-white/5 hover:bg-[#1565C0]/20 text-[#90CAF9] transition-colors border border-white/10"
                              title="View & Download Pass"
                            >
                              <FontAwesomeIcon icon={faEye} className="h-3.5 w-3.5" />
                            </button>

                            {/* Delete */}
                            <button
                              onClick={() => {
                                setSelectedDeleteParticipant(p);
                                setIsDeleteModalOpen(true);
                              }}
                              className="p-1.5 rounded-lg bg-white/5 hover:bg-rose-500/20 text-rose-400 transition-colors border border-white/10"
                              title="Delete Participant"
                            >
                              <FontAwesomeIcon icon={faTrash} className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>

          {/* 50 Per Page Pagination Bar */}
          <div className="bg-[#050E1A]/90 px-4 sm:px-6 py-3 border-t border-white/10 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-slate-400">
            <div>
              Showing <strong className="text-white">{startItem}</strong> to{' '}
              <strong className="text-white">{endItem}</strong> of{' '}
              <strong className="text-white">{totalCount}</strong> participants (Page {currentPage} of{' '}
              {totalPages})
            </div>

            <div className="flex items-center space-x-1.5">
              {/* First Page */}
              <button
                onClick={() => setCurrentPage(1)}
                disabled={currentPage <= 1 || loading}
                title="First Page"
                className="p-2 rounded-lg bg-white/5 hover:bg-white/10 text-slate-300 disabled:opacity-30 disabled:pointer-events-none transition-colors border border-white/10"
              >
                <FontAwesomeIcon icon={faAngleDoubleLeft} className="h-3 w-3" />
              </button>

              {/* Prev Page */}
              <button
                onClick={() => setCurrentPage((prev) => Math.max(1, prev - 1))}
                disabled={currentPage <= 1 || loading}
                title="Previous 50"
                className="px-3 py-1.5 rounded-lg bg-white/5 hover:bg-white/10 text-slate-300 font-semibold disabled:opacity-30 disabled:pointer-events-none transition-colors border border-white/10 flex items-center space-x-1"
              >
                <FontAwesomeIcon icon={faChevronLeft} className="h-2.5 w-2.5" />
                <span>Prev</span>
              </button>

              {/* Page Numbers */}
              {Array.from({ length: totalPages }, (_, i) => i + 1)
                .filter((p) => p === 1 || p === totalPages || Math.abs(p - currentPage) <= 1)
                .map((pageNum, idx, arr) => {
                  const showEllipsis = idx > 0 && pageNum - arr[idx - 1] > 1;
                  return (
                    <div key={pageNum} className="flex items-center">
                      {showEllipsis && <span className="px-1.5 text-slate-500">...</span>}
                      <button
                        onClick={() => setCurrentPage(pageNum)}
                        disabled={loading}
                        className={`min-w-[32px] h-8 rounded-lg text-xs font-bold transition-all ${
                          currentPage === pageNum
                            ? 'bg-gradient-to-r from-[#1565C0] to-[#2196F3] text-white shadow-md shadow-[#1565C0]/30'
                            : 'bg-white/5 hover:bg-white/10 text-slate-300 border border-white/10'
                        }`}
                      >
                        {pageNum}
                      </button>
                    </div>
                  );
                })}

              {/* Next Page */}
              <button
                onClick={() => setCurrentPage((prev) => Math.min(totalPages, prev + 1))}
                disabled={currentPage >= totalPages || loading}
                title="Next 50"
                className="px-3 py-1.5 rounded-lg bg-white/5 hover:bg-white/10 text-slate-300 font-semibold disabled:opacity-30 disabled:pointer-events-none transition-colors border border-white/10 flex items-center space-x-1"
              >
                <span>Next</span>
                <FontAwesomeIcon icon={faChevronRight} className="h-2.5 w-2.5" />
              </button>

              {/* Last Page */}
              <button
                onClick={() => setCurrentPage(totalPages)}
                disabled={currentPage >= totalPages || loading}
                title="Last Page"
                className="p-2 rounded-lg bg-white/5 hover:bg-white/10 text-slate-300 disabled:opacity-30 disabled:pointer-events-none transition-colors border border-white/10"
              >
                <FontAwesomeIcon icon={faAngleDoubleRight} className="h-3 w-3" />
              </button>
            </div>
          </div>
        </div>

        {/* View Saved Pass Modal */}
        <ViewPassModal
          isOpen={isPassModalOpen}
          participant={selectedPassParticipant}
          onClose={() => {
            setIsPassModalOpen(false);
            setSelectedPassParticipant(null);
          }}
        />

        {/* Delete Confirmation Modal */}
        <DeleteConfirmModal
          isOpen={isDeleteModalOpen}
          participantName={selectedDeleteParticipant?.name || ''}
          onConfirm={handleConfirmDelete}
          onCancel={() => {
            setIsDeleteModalOpen(false);
            setSelectedDeleteParticipant(null);
          }}
          isDeleting={isDeleting}
        />

        {/* Bulk Sheet Import Modal */}
        {isBulkImportOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4">
            <div className="w-full max-w-xl rounded-3xl glass-card border border-white/15 p-6 space-y-4 shadow-2xl">
              <h3 className="text-lg font-bold text-white flex items-center space-x-2">
                <FontAwesomeIcon icon={faPaste} className="h-4 w-4 text-[#FF9800]" />
                <span>Bulk Import Google Sheet Rows</span>
              </h3>
              <p className="text-xs text-slate-400">
                Paste multiple rows copied directly from Google Sheets. Each line will be automatically parsed into a participant record.
              </p>

              <textarea
                rows={8}
                value={bulkText}
                onChange={(e) => setBulkText(e.target.value)}
                placeholder="Paste multiple Google Sheet rows here..."
                className="w-full rounded-2xl bg-[#050E1A] border border-white/15 p-4 text-xs font-mono text-white placeholder-slate-500 focus:border-[#2196F3] focus:ring-1"
              />

              {importStatus && (
                <div className="p-3 rounded-xl bg-[#1565C0]/15 border border-[#1565C0]/30 text-[#90CAF9] text-xs">
                  {importStatus}
                </div>
              )}

              <div className="flex justify-end space-x-3">
                <button
                  onClick={() => setIsBulkImportOpen(false)}
                  className="px-4 py-2 rounded-xl bg-slate-800 text-slate-300 text-xs font-semibold"
                >
                  Cancel
                </button>
                <button
                  onClick={handleBulkImport}
                  disabled={isImporting}
                  className="px-5 py-2 rounded-xl bg-[#1565C0] hover:bg-[#1976D2] text-white text-xs font-semibold shadow-lg shadow-[#1565C0]/30"
                >
                  {isImporting ? 'Processing...' : 'Import Rows'}
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Google Sheets Live Sync Modal */}
        {isSyncModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4">
            <div className="w-full max-w-md rounded-3xl glass-card border border-white/15 p-6 space-y-4 shadow-2xl">
              <h3 className="text-lg font-bold text-white flex items-center space-x-2">
                <FontAwesomeIcon
                  icon={faSync}
                  className={`h-4 w-4 text-[#2196F3] ${isSyncing ? 'animate-spin' : ''}`}
                />
                <span>Live Google Sheet Sync</span>
              </h3>
              <p className="text-xs text-slate-400 leading-relaxed">
                Connect and synchronize your database with the registered Google Sheet:
                <br />
                <a
                  href="https://docs.google.com/spreadsheets/d/15g9tzSwQ4rAzFXfzbfIUTHtwKn1plaNUqJ7RxSvEZo0/edit#gid=647219986"
                  target="_blank"
                  rel="noreferrer"
                  className="text-[#2196F3] hover:underline font-semibold block mt-1"
                >
                  Open Google Sheet ↗
                </a>
              </p>

              {syncStatus && (
                <div
                  className={`p-3.5 rounded-2xl text-xs space-y-1.5 border ${
                    syncStatus.success
                      ? 'bg-[#2E7D32]/15 border-[#2E7D32]/30 text-[#4CAF50]'
                      : 'bg-rose-500/15 border-rose-500/30 text-rose-300'
                  }`}
                >
                  <p className="font-bold">{syncStatus.success ? 'Sync Successful!' : 'Sync Failed'}</p>
                  <p className="leading-relaxed">{syncStatus.message}</p>
                </div>
              )}

              <div className="flex justify-end space-x-3 pt-2">
                <button
                  onClick={() => {
                    setIsSyncModalOpen(false);
                    setSyncStatus(null);
                  }}
                  className="px-4 py-2 rounded-xl bg-slate-800 text-slate-300 text-xs font-semibold hover:bg-slate-700 transition"
                >
                  Close
                </button>
                <button
                  onClick={handleSyncGoogleSheet}
                  disabled={isSyncing}
                  className="px-5 py-2 rounded-xl bg-gradient-to-r from-[#1565C0] to-[#2196F3] hover:opacity-95 text-white text-xs font-bold shadow-lg shadow-[#1565C0]/30 active:scale-[0.98] transition-all disabled:opacity-50"
                >
                  {isSyncing ? 'Syncing...' : 'Sync Now'}
                </button>
              </div>
            </div>
          </div>
        )}
      </main>

      {/* Subtle Footer */}
      <footer className="py-4 text-center text-[11px] text-slate-400 border-t border-white/10">
        © 2026 MIWAY Conclave | Attendance Management System
      </footer>
    </div>
  );
}
