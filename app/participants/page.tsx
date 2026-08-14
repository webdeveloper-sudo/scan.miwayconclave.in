'use client';

import { useState, useEffect } from 'react';
import Navbar from '@/components/Navbar';
import ViewPassModal from '@/components/ViewPassModal';
import DeleteConfirmModal from '@/components/DeleteConfirmModal';
import { ParticipantData } from '@/lib/db';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import {
  faSearch,
  faFilter,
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
} from '@fortawesome/free-solid-svg-icons';

export default function ParticipantsPage() {
  const [participants, setParticipants] = useState<ParticipantData[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'MARKED' | 'UNMARKED'>('ALL');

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

  const fetchParticipants = async () => {
    try {
      setLoading(true);
      const params = new URLSearchParams();
      if (searchQuery) params.append('q', searchQuery);
      if (statusFilter !== 'ALL') params.append('status', statusFilter);

      const res = await fetch(`/api/participants?${params.toString()}`);
      const data = await res.json();

      if (data.success) {
        setParticipants(data.data || []);
      }
    } catch (err) {
      console.error('Failed to fetch participants:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleSyncGoogleSheet = async () => {
    try {
      setIsSyncing(true);
      setSyncStatus(null);
      const res = await fetch('/api/sheets/sync', { method: 'POST' });
      const data = await res.json();
      
      setSyncStatus({ success: data.success, message: data.message });
      
      if (data.success) {
        fetchParticipants();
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

  useEffect(() => {
    fetchParticipants();
  }, [searchQuery, statusFilter]);

  // Toggle Attendance
  const handleToggleAttendance = async (participant: ParticipantData) => {
    const newStatus = participant.attendanceStatus === 'MARKED' ? 'UNMARKED' : 'MARKED';
    try {
      // Optimistic update
      setParticipants((prev) =>
        prev.map((p) =>
          p.id === participant.id
            ? {
                ...p,
                attendanceStatus: newStatus,
                attendanceTimestamp: newStatus === 'MARKED' ? new Date().toISOString() : null,
              }
            : p
        )
      );

      const res = await fetch(`/api/participants/${participant.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ attendanceStatus: newStatus }),
      });

      const data = await res.json();
      if (!res.ok || !data.success) {
        fetchParticipants(); // revert on error
      }
    } catch (err) {
      console.error('Failed to toggle attendance:', err);
      fetchParticipants();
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
        fetchParticipants();
      }
    } catch (err) {
      console.error('Failed to delete participant:', err);
    } fontFinally: {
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
        fetchParticipants();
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

  // Statistics calculation
  const totalCount = participants.length;
  const markedCount = participants.filter((p) => p.attendanceStatus === 'MARKED').length;
  const unmarkedCount = totalCount - markedCount;
  const attendanceRate = totalCount > 0 ? Math.round((markedCount / totalCount) * 100) : 0;

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col">
      <Navbar />

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 py-8 space-y-8">
        {/* Header & Quick Action Buttons */}
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div>
            <h1 className="text-3xl font-extrabold text-white tracking-tight">Registered Participants</h1>
            <p className="text-slate-400 text-sm">
              Manage participant records, attendance status, QR passes, and export event data.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            {/* Bulk Import Button */}
            <button
              onClick={() => setIsBulkImportOpen(true)}
              className="flex items-center space-x-2 px-4 py-2.5 rounded-xl bg-slate-900 border border-slate-800 hover:bg-slate-800 text-slate-200 text-sm font-semibold transition-all"
            >
              <FontAwesomeIcon icon={faPaste} className="h-4 w-4 text-indigo-400" />
              <span>Import Sheet Rows</span>
            </button>

            {/* Live Sync Button */}
            <button
              onClick={() => setIsSyncModalOpen(true)}
              className="flex items-center space-x-2 px-4 py-2.5 rounded-xl bg-slate-900 border border-slate-800 hover:bg-slate-800 text-slate-200 text-sm font-semibold transition-all"
            >
              <FontAwesomeIcon icon={faSync} className={`h-4 w-4 text-indigo-400 ${isSyncing ? 'animate-spin' : ''}`} />
              <span>Sync Live Sheet</span>
            </button>

            {/* Export CSV Button */}
            <button
              onClick={handleExportCSV}
              className="flex items-center space-x-2 px-4 py-2.5 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white text-sm font-semibold shadow-lg shadow-emerald-600/20 transition-all active:scale-[0.98]"
            >
              <FontAwesomeIcon icon={faFileCsv} className="h-4 w-4" />
              <span>Export CSV</span>
            </button>
          </div>
        </div>

        {/* Overview Stats Cards */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <div className="p-5 rounded-2xl bg-slate-900 border border-slate-800 space-y-1">
            <div className="flex items-center justify-between text-slate-400">
              <span className="text-xs font-semibold uppercase tracking-wider">Total Registered</span>
              <FontAwesomeIcon icon={faUsers} className="h-4 w-4 text-indigo-400" />
            </div>
            <p className="text-2xl font-bold text-white">{totalCount}</p>
          </div>

          <div className="p-5 rounded-2xl bg-slate-900 border border-slate-800 space-y-1">
            <div className="flex items-center justify-between text-slate-400">
              <span className="text-xs font-semibold uppercase tracking-wider">Attendance Marked</span>
              <FontAwesomeIcon icon={faUserCheck} className="h-4 w-4 text-emerald-400" />
            </div>
            <p className="text-2xl font-bold text-emerald-400">{markedCount}</p>
          </div>

          <div className="p-5 rounded-2xl bg-slate-900 border border-slate-800 space-y-1">
            <div className="flex items-center justify-between text-slate-400">
              <span className="text-xs font-semibold uppercase tracking-wider">Pending / Unmarked</span>
              <FontAwesomeIcon icon={faUserClock} className="h-4 w-4 text-amber-400" />
            </div>
            <p className="text-2xl font-bold text-amber-400">{unmarkedCount}</p>
          </div>

          <div className="p-5 rounded-2xl bg-slate-900 border border-slate-800 space-y-1">
            <div className="flex items-center justify-between text-slate-400">
              <span className="text-xs font-semibold uppercase tracking-wider">Attendance Rate</span>
              <FontAwesomeIcon icon={faSync} className="h-4 w-4 text-purple-400" />
            </div>
            <p className="text-2xl font-bold text-indigo-400">{attendanceRate}%</p>
          </div>
        </div>

        {/* Search Bar & Attendance Filter Pills */}
        <div className="flex flex-col md:flex-row gap-4 justify-between items-center bg-slate-900 p-4 rounded-2xl border border-slate-800">
          {/* Search Input */}
          <div className="relative w-full md:max-w-md">
            <FontAwesomeIcon
              icon={faSearch}
              className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-500"
            />
            <input
              type="text"
              placeholder="Search by Name, Mobile, Email, Organization..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full rounded-xl bg-slate-950 border border-slate-700 pl-10 pr-4 py-2 text-sm text-white placeholder-slate-500 focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500"
            />
          </div>

          {/* Filter Pills */}
          <div className="flex items-center space-x-2 w-full md:w-auto overflow-x-auto">
            <button
              onClick={() => setStatusFilter('ALL')}
              className={`px-4 py-2 rounded-xl text-xs font-bold transition-all ${
                statusFilter === 'ALL'
                  ? 'bg-indigo-600 text-white shadow-md'
                  : 'bg-slate-950 text-slate-400 hover:text-white border border-slate-800'
              }`}
            >
              All ({totalCount})
            </button>

            <button
              onClick={() => setStatusFilter('MARKED')}
              className={`px-4 py-2 rounded-xl text-xs font-bold transition-all ${
                statusFilter === 'MARKED'
                  ? 'bg-emerald-600 text-white shadow-md'
                  : 'bg-slate-950 text-slate-400 hover:text-white border border-slate-800'
              }`}
            >
              Marked ({markedCount})
            </button>

            <button
              onClick={() => setStatusFilter('UNMARKED')}
              className={`px-4 py-2 rounded-xl text-xs font-bold transition-all ${
                statusFilter === 'UNMARKED'
                  ? 'bg-amber-600 text-white shadow-md'
                  : 'bg-slate-950 text-slate-400 hover:text-white border border-slate-800'
              }`}
            >
              Not Marked ({unmarkedCount})
            </button>
          </div>
        </div>

        {/* Participants Table */}
        <div className="overflow-hidden rounded-3xl bg-slate-900 border border-slate-800 shadow-xl">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm text-slate-300">
              <thead className="bg-slate-950/80 text-xs font-bold uppercase tracking-wider text-slate-400 border-b border-slate-800">
                <tr>
                  <th className="px-6 py-4">Participant Details</th>
                  <th className="px-6 py-4">Organization / Role</th>
                  <th className="px-6 py-4">Attendance Status</th>
                  <th className="px-6 py-4 text-center">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800">
                {loading ? (
                  <tr>
                    <td colSpan={4} className="px-6 py-12 text-center text-slate-500">
                      Loading participants dataset...
                    </td>
                  </tr>
                ) : participants.length === 0 ? (
                  <tr>
                    <td colSpan={4} className="px-6 py-12 text-center text-slate-500">
                      No registered participants found matching your criteria.
                    </td>
                  </tr>
                ) : (
                  participants.map((p) => {
                    const isMarked = p.attendanceStatus === 'MARKED';

                    return (
                      <tr key={p.id} className="hover:bg-slate-800/50 transition-colors">
                        {/* Name & Contact */}
                        <td className="px-6 py-4">
                          <div className="font-bold text-white text-base">{p.name}</div>
                          <div className="text-xs font-mono text-indigo-300">{p.mobile}</div>
                          {p.email && <div className="text-xs text-slate-400">{p.email}</div>}
                        </td>

                        {/* Org & Role */}
                        <td className="px-6 py-4">
                          {p.organization ? (
                            <div>
                              <div className="font-medium text-slate-200">{p.organization}</div>
                              {p.designation && (
                                <div className="text-xs text-slate-400">{p.designation}</div>
                              )}
                            </div>
                          ) : (
                            <span className="text-xs text-slate-500">—</span>
                          )}
                        </td>

                        {/* Attendance Badge & Timestamp */}
                        <td className="px-6 py-4">
                          <div className="space-y-1">
                            <span
                              className={`inline-flex items-center space-x-1.5 px-3 py-1 rounded-full text-xs font-bold ${
                                isMarked
                                  ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/30'
                                  : 'bg-amber-500/10 text-amber-400 border border-amber-500/30'
                              }`}
                            >
                              <FontAwesomeIcon
                                icon={isMarked ? faCheckCircle : faXmarkCircle}
                                className="h-3.5 w-3.5"
                              />
                              <span>{isMarked ? 'Marked' : 'Not Marked'}</span>
                            </span>
                            {isMarked && p.attendanceTimestamp && (
                              <div className="text-[11px] text-slate-400 font-mono">
                                {new Date(p.attendanceTimestamp).toLocaleTimeString([], {
                                  hour: '2-digit',
                                  minute: '2-digit',
                                })}
                              </div>
                            )}
                          </div>
                        </td>

                        {/* Actions */}
                        <td className="px-6 py-4 text-center">
                          <div className="flex items-center justify-center space-x-2">
                            {/* Toggle Attendance Button */}
                            <button
                              onClick={() => handleToggleAttendance(p)}
                              className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-all ${
                                isMarked
                                  ? 'bg-amber-500/10 border border-amber-500/30 text-amber-400 hover:bg-amber-500/20'
                                  : 'bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 hover:bg-emerald-500/20'
                              }`}
                            >
                              {isMarked ? 'Unmark' : 'Mark Attendance'}
                            </button>

                            {/* View Pass Button */}
                            <button
                              onClick={() => {
                                setSelectedPassParticipant(p);
                                setIsPassModalOpen(true);
                              }}
                              className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-indigo-300 transition-colors"
                              title="View & Download Pass"
                            >
                              <FontAwesomeIcon icon={faEye} className="h-4 w-4" />
                            </button>

                            {/* Delete Participant Button */}
                            <button
                              onClick={() => {
                                setSelectedDeleteParticipant(p);
                                setIsDeleteModalOpen(true);
                              }}
                              className="p-2 rounded-xl bg-slate-800 hover:bg-rose-500/20 text-rose-400 transition-colors"
                              title="Delete Participant"
                            >
                              <FontAwesomeIcon icon={faTrash} className="h-4 w-4" />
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
        </div>

        {/* View Saved QR Pass Modal */}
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
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 backdrop-blur-sm p-4">
            <div className="w-full max-w-xl rounded-3xl bg-slate-900 border border-slate-800 p-6 space-y-4 shadow-2xl">
              <h3 className="text-xl font-bold text-white flex items-center space-x-2">
                <FontAwesomeIcon icon={faPaste} className="h-5 w-5 text-indigo-400" />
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
                className="w-full rounded-2xl bg-slate-950 border border-slate-700 p-4 text-xs font-mono text-white placeholder-slate-500 focus:border-indigo-500 focus:ring-1"
              />

              {importStatus && (
                <div className="p-3 rounded-xl bg-indigo-500/10 border border-indigo-500/30 text-indigo-300 text-xs">
                  {importStatus}
                </div>
              )}

              <div className="flex justify-end space-x-3">
                <button
                  onClick={() => setIsBulkImportOpen(false)}
                  className="px-4 py-2 rounded-xl bg-slate-800 text-slate-300 text-sm font-semibold"
                >
                  Cancel
                </button>
                <button
                  onClick={handleBulkImport}
                  disabled={isImporting}
                  className="px-6 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-sm font-semibold shadow-lg shadow-indigo-600/30"
                >
                  {isImporting ? 'Processing Sheet...' : 'Import Dataset'}
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Google Sheets Sync Modal */}
        {isSyncModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 backdrop-blur-sm p-4">
            <div className="w-full max-w-md rounded-3xl bg-slate-900 border border-slate-800 p-6 space-y-4 shadow-2xl">
              <h3 className="text-xl font-bold text-white flex items-center space-x-2">
                <FontAwesomeIcon icon={faSync} className={`h-5 w-5 text-indigo-400 ${isSyncing ? 'animate-spin' : ''}`} />
                <span>Live Google Sheet Sync</span>
              </h3>
              <p className="text-xs text-slate-400 leading-relaxed">
                Connect and synchronize your local PostgreSQL database with the registered Google Sheet:
                <br />
                <a 
                  href="https://docs.google.com/spreadsheets/d/15g9tzSwQ4rAzFXfzbfIUTHtwKn1plaNUqJ7RxSvEZo0/edit#gid=647219986" 
                  target="_blank" 
                  rel="noreferrer"
                  className="text-indigo-400 hover:underline font-semibold block mt-1"
                >
                  Open Google Sheet ↗
                </a>
              </p>

              {syncStatus && (
                <div className={`p-4 rounded-2xl text-xs space-y-2 border ${
                  syncStatus.success 
                    ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-300' 
                    : 'bg-rose-500/10 border-rose-500/30 text-rose-300'
                }`}>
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
                  className="px-4 py-2 rounded-xl bg-slate-800 text-slate-300 text-sm font-semibold hover:bg-slate-700 transition"
                >
                  Close
                </button>
                <button
                  onClick={handleSyncGoogleSheet}
                  disabled={isSyncing}
                  className="px-6 py-2 rounded-xl bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-500 hover:to-purple-500 text-white text-sm font-semibold shadow-lg shadow-indigo-600/30 active:scale-[0.98] transition-all disabled:opacity-50"
                >
                  {isSyncing ? 'Syncing...' : 'Sync Now'}
                </button>
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
