import { prisma } from './prisma';
import fs from 'fs';
import path from 'path';

export interface ParticipantData {
  id?: string;
  name: string;
  mobile: string;
  email?: string | null;
  organization?: string | null;
  designation?: string | null;
  customFields?: any;
  qrToken?: string;
  attendanceStatus?: 'UNMARKED' | 'MARKED';
  attendanceTimestamp?: Date | string | null;
  createdAt?: Date | string;
  updatedAt?: Date | string;
}

// Local persistent file cache path
const DATA_DIR = path.join(process.cwd(), 'data');
const DATA_FILE = path.join(DATA_DIR, 'participants_store.json');

// In-Memory map
const memoryStore = new Map<string, ParticipantData>();
let isInitialized = false;

// Fast timeout helper to guarantee DB queries NEVER freeze the application
function withTimeout<T>(promise: Promise<T>, timeoutMs = 2000): Promise<T> {
  return Promise.race([
    promise,
    new Promise<T>((_, reject) =>
      setTimeout(() => reject(new Error(`Database operation timed out after ${timeoutMs}ms`)), timeoutMs)
    ),
  ]);
}

// Load from disk on startup
function initializeLocalStore() {
  if (isInitialized) return;
  isInitialized = true;

  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }

    if (fs.existsSync(DATA_FILE)) {
      const raw = fs.readFileSync(DATA_FILE, 'utf-8');
      if (raw.trim()) {
        const parsed: ParticipantData[] = JSON.parse(raw);
        for (const p of parsed) {
          if (p.mobile) {
            memoryStore.set(p.mobile.trim(), p);
          }
        }
      }
    }
  } catch (err) {
    console.error('Error initializing local participant store:', err);
  }

  // If completely empty, provide initial seed
  if (memoryStore.size === 0) {
    const seed: ParticipantData[] = [
      {
        id: 'p-101',
        name: 'Rahul Sharma',
        mobile: '9876543210',
        email: 'rahul.sharma@example.com',
        organization: 'TechCorp Solutions',
        designation: 'Senior Developer',
        qrToken: 'QR-PASS-101-RAHUL',
        attendanceStatus: 'UNMARKED',
        attendanceTimestamp: null,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      },
      {
        id: 'p-102',
        name: 'Priya Patel',
        mobile: '9876543211',
        email: 'priya.patel@example.com',
        organization: 'Innovate Labs',
        designation: 'Product Manager',
        qrToken: 'QR-PASS-102-PRIYA',
        attendanceStatus: 'MARKED',
        attendanceTimestamp: new Date(Date.now() - 3600000).toISOString(),
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      },
      {
        id: 'p-103',
        name: 'Ankit Verma',
        mobile: '9876543212',
        email: 'ankit.v@example.com',
        organization: 'Global Systems',
        designation: 'DevOps Engineer',
        qrToken: 'QR-PASS-103-ANKIT',
        attendanceStatus: 'UNMARKED',
        attendanceTimestamp: null,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      },
    ];
    for (const p of seed) {
      memoryStore.set(p.mobile, p);
    }
    saveLocalStore();
  }
}

// Debounced save to disk
let saveTimeout: NodeJS.Timeout | null = null;
function saveLocalStore() {
  if (saveTimeout) clearTimeout(saveTimeout);
  saveTimeout = setTimeout(() => {
    try {
      if (!fs.existsSync(DATA_DIR)) {
        fs.mkdirSync(DATA_DIR, { recursive: true });
      }
      const data = Array.from(memoryStore.values());
      fs.writeFileSync(DATA_FILE, JSON.stringify(data, null, 2), 'utf-8');
    } catch (err) {
      console.error('Error saving local participants store:', err);
    }
  }, 100);
}

export async function upsertParticipant(data: {
  name: string;
  mobile: string;
  email?: string;
  organization?: string;
  designation?: string;
  customFields?: Record<string, any>;
}): Promise<ParticipantData> {
  initializeLocalStore();
  const cleanMobile = data.mobile.trim();
  const cleanName = data.name.trim();

  // Try DB with fast timeout
  try {
    const existing = await withTimeout(
      prisma.participant.findUnique({
        where: { mobile: cleanMobile },
      }),
      1800
    );

    if (existing) {
      const updated = await withTimeout(
        prisma.participant.update({
          where: { mobile: cleanMobile },
          data: {
            name: cleanName,
            email: data.email || null,
            organization: data.organization || null,
            designation: data.designation || null,
            customFields: data.customFields ?? undefined,
          },
        }),
        1800
      );
      memoryStore.set(cleanMobile, updated);
      saveLocalStore();
      return updated;
    } else {
      const created = await withTimeout(
        prisma.participant.create({
          data: {
            name: cleanName,
            mobile: cleanMobile,
            email: data.email || null,
            organization: data.organization || null,
            designation: data.designation || null,
            customFields: data.customFields ?? undefined,
          },
        }),
        1800
      );
      memoryStore.set(cleanMobile, created);
      saveLocalStore();
      return created;
    }
  } catch (err) {
    // Instant fallback to local store
    const existing = memoryStore.get(cleanMobile);
    const id = existing?.id || `p-${Date.now()}-${Math.floor(Math.random() * 1000)}`;
    const qrToken =
      existing?.qrToken ||
      `QR-PASS-${Date.now()}-${Math.random().toString(36).substring(2, 7).toUpperCase()}`;

    const participant: ParticipantData = {
      id,
      name: cleanName,
      mobile: cleanMobile,
      email: data.email || null,
      organization: data.organization || null,
      designation: data.designation || null,
      customFields: data.customFields || null,
      qrToken,
      attendanceStatus: existing?.attendanceStatus || 'UNMARKED',
      attendanceTimestamp: existing?.attendanceTimestamp || null,
      createdAt: existing?.createdAt || new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    memoryStore.set(cleanMobile, participant);
    saveLocalStore();
    return participant;
  }
}

export interface PaginatedResult {
  data: ParticipantData[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
  stats: {
    totalCount: number;
    markedCount: number;
    unmarkedCount: number;
    attendanceRate: number;
  };
}

export async function getParticipantsPaginated(options: {
  page?: number;
  limit?: number;
  query?: string;
  statusFilter?: 'ALL' | 'MARKED' | 'UNMARKED';
}): Promise<PaginatedResult> {
  initializeLocalStore();
  const page = Math.max(1, options.page || 1);
  const limit = Math.max(1, Math.min(200, options.limit || 50)); // Default 50 per page
  const query = options.query?.trim() || '';
  const statusFilter = options.statusFilter || 'ALL';

  // Try DB with fast timeout
  try {
    const whereClause: any = {};

    if (statusFilter === 'MARKED') {
      whereClause.attendanceStatus = 'MARKED';
    } else if (statusFilter === 'UNMARKED') {
      whereClause.attendanceStatus = 'UNMARKED';
    }

    if (query) {
      whereClause.OR = [
        { name: { contains: query, mode: 'insensitive' } },
        { mobile: { contains: query, mode: 'insensitive' } },
        { email: { contains: query, mode: 'insensitive' } },
        { organization: { contains: query, mode: 'insensitive' } },
      ];
    }

    const [items, totalFiltered, totalAll, totalMarked] = await withTimeout(
      Promise.all([
        prisma.participant.findMany({
          where: whereClause,
          orderBy: { createdAt: 'desc' },
          skip: (page - 1) * limit,
          take: limit,
        }),
        prisma.participant.count({ where: whereClause }),
        prisma.participant.count(),
        prisma.participant.count({ where: { attendanceStatus: 'MARKED' } }),
      ]),
      1800
    );

    // Sync to memoryStore in background
    for (const item of items) {
      memoryStore.set(item.mobile, item);
    }
    saveLocalStore();

    const totalUnmarked = totalAll - totalMarked;
    const attendanceRate = totalAll > 0 ? Math.round((totalMarked / totalAll) * 100) : 0;

    return {
      data: items,
      total: totalFiltered,
      page,
      limit,
      totalPages: Math.ceil(totalFiltered / limit) || 1,
      stats: {
        totalCount: totalAll,
        markedCount: totalMarked,
        unmarkedCount: totalUnmarked,
        attendanceRate,
      },
    };
  } catch (err) {
    // Instant fallback to local store
    const allItems = Array.from(memoryStore.values());
    const totalAll = allItems.length;
    const totalMarked = allItems.filter((p) => p.attendanceStatus === 'MARKED').length;
    const totalUnmarked = totalAll - totalMarked;
    const attendanceRate = totalAll > 0 ? Math.round((totalMarked / totalAll) * 100) : 0;

    let filtered = allItems;
    if (statusFilter === 'MARKED') {
      filtered = filtered.filter((p) => p.attendanceStatus === 'MARKED');
    } else if (statusFilter === 'UNMARKED') {
      filtered = filtered.filter((p) => p.attendanceStatus === 'UNMARKED');
    }

    if (query) {
      const q = query.toLowerCase();
      filtered = filtered.filter(
        (p) =>
          p.name.toLowerCase().includes(q) ||
          p.mobile.includes(q) ||
          (p.email && p.email.toLowerCase().includes(q)) ||
          (p.organization && p.organization.toLowerCase().includes(q))
      );
    }

    filtered.sort((a, b) => new Date(b.createdAt!).getTime() - new Date(a.createdAt!).getTime());

    const totalFiltered = filtered.length;
    const startIndex = (page - 1) * limit;
    const paginatedItems = filtered.slice(startIndex, startIndex + limit);

    return {
      data: paginatedItems,
      total: totalFiltered,
      page,
      limit,
      totalPages: Math.ceil(totalFiltered / limit) || 1,
      stats: {
        totalCount: totalAll,
        markedCount: totalMarked,
        unmarkedCount: totalUnmarked,
        attendanceRate,
      },
    };
  }
}

export async function getParticipants(query?: string, statusFilter?: 'ALL' | 'MARKED' | 'UNMARKED') {
  initializeLocalStore();
  try {
    const whereClause: any = {};
    if (statusFilter === 'MARKED') whereClause.attendanceStatus = 'MARKED';
    else if (statusFilter === 'UNMARKED') whereClause.attendanceStatus = 'UNMARKED';

    if (query && query.trim() !== '') {
      const q = query.trim();
      whereClause.OR = [
        { name: { contains: q, mode: 'insensitive' } },
        { mobile: { contains: q, mode: 'insensitive' } },
        { email: { contains: q, mode: 'insensitive' } },
        { organization: { contains: q, mode: 'insensitive' } },
      ];
    }

    const participants = await withTimeout(
      prisma.participant.findMany({
        where: whereClause,
        orderBy: { createdAt: 'desc' },
      }),
      1800
    );

    return participants;
  } catch (err) {
    let list = Array.from(memoryStore.values());
    if (statusFilter === 'MARKED') list = list.filter((p) => p.attendanceStatus === 'MARKED');
    else if (statusFilter === 'UNMARKED') list = list.filter((p) => p.attendanceStatus === 'UNMARKED');

    if (query && query.trim() !== '') {
      const q = query.trim().toLowerCase();
      list = list.filter(
        (p) =>
          p.name.toLowerCase().includes(q) ||
          p.mobile.includes(q) ||
          (p.email && p.email.toLowerCase().includes(q)) ||
          (p.organization && p.organization.toLowerCase().includes(q))
      );
    }
    return list.sort((a, b) => new Date(b.createdAt!).getTime() - new Date(a.createdAt!).getTime());
  }
}

export async function getParticipantByQrToken(qrToken: string): Promise<ParticipantData | null> {
  initializeLocalStore();
  try {
    const participant = await withTimeout(
      prisma.participant.findUnique({
        where: { qrToken },
      }),
      1800
    );
    return participant;
  } catch (err) {
    for (const p of memoryStore.values()) {
      if (p.qrToken === qrToken) return p;
    }
    return null;
  }
}

export async function getParticipantById(id: string): Promise<ParticipantData | null> {
  initializeLocalStore();
  try {
    const participant = await withTimeout(
      prisma.participant.findUnique({
        where: { id },
      }),
      1800
    );
    return participant;
  } catch (err) {
    for (const p of memoryStore.values()) {
      if (p.id === id) return p;
    }
    return null;
  }
}

export interface ScanResultSuccess {
  success: true;
  status: 'MARKED' | 'ALREADY_MARKED';
  participant: ParticipantData;
  message: string;
}

export interface ScanResultError {
  success: false;
  error: string;
}

export type ScanResult = ScanResultSuccess | ScanResultError;

export async function scanAndMarkAttendance(qrToken: string, scannedBy?: string): Promise<ScanResult> {
  initializeLocalStore();
  const now = new Date();

  try {
    const result = await withTimeout(
      prisma.$transaction(async (tx: any) => {
        const participant = await tx.participant.findUnique({
          where: { qrToken },
        });

        if (!participant) {
          return { success: false, error: 'Participant QR pass not registered in database.' };
        }

        if (participant.attendanceStatus === 'MARKED') {
          return {
            success: true,
            status: 'ALREADY_MARKED' as const,
            participant,
            message: `Attendance was already marked at ${
              participant.attendanceTimestamp
                ? new Date(participant.attendanceTimestamp).toLocaleTimeString()
                : 'an earlier time'
            }.`,
          };
        }

        const updated = await tx.participant.update({
          where: { id: participant.id },
          data: {
            attendanceStatus: 'MARKED',
            attendanceTimestamp: now,
          },
        });

        await tx.attendanceLog.create({
          data: {
            participantId: participant.id,
            action: 'SCAN_MARKED',
            scannedBy: scannedBy || 'VOLUNTEER_SCANNER',
            timestamp: now,
          },
        });

        return {
          success: true,
          status: 'MARKED' as const,
          participant: updated,
          message: 'Attendance successfully marked!',
        };
      }),
      1800
    );

    if (result.success && result.participant) {
      memoryStore.set(result.participant.mobile, result.participant);
      saveLocalStore();
    }
    return result as ScanResult;
  } catch (err) {
    let p: ParticipantData | null = null;
    for (const item of memoryStore.values()) {
      if (item.qrToken === qrToken) {
        p = item;
        break;
      }
    }

    if (!p) {
      return { success: false, error: 'Participant QR pass not registered in database.' };
    }

    if (p.attendanceStatus === 'MARKED') {
      return {
        success: true,
        status: 'ALREADY_MARKED' as const,
        participant: p,
        message: `Attendance was already marked at ${
          p.attendanceTimestamp ? new Date(p.attendanceTimestamp).toLocaleTimeString() : 'an earlier time'
        }.`,
      };
    }

    p.attendanceStatus = 'MARKED';
    p.attendanceTimestamp = now.toISOString();
    p.updatedAt = now.toISOString();
    memoryStore.set(p.mobile, p);
    saveLocalStore();

    return {
      success: true,
      status: 'MARKED' as const,
      participant: p,
      message: 'Attendance successfully marked!',
    };
  }
}

export async function setAttendanceStatus(participantId: string, status: 'MARKED' | 'UNMARKED') {
  initializeLocalStore();
  const now = new Date();
  try {
    const updated = await withTimeout(
      prisma.participant.update({
        where: { id: participantId },
        data: {
          attendanceStatus: status,
          attendanceTimestamp: status === 'MARKED' ? now : null,
        },
      }),
      1800
    );
    memoryStore.set(updated.mobile, updated);
    saveLocalStore();
    return updated;
  } catch (err) {
    let target: ParticipantData | null = null;
    for (const p of memoryStore.values()) {
      if (p.id === participantId) {
        target = p;
        break;
      }
    }

    if (target) {
      target.attendanceStatus = status;
      target.attendanceTimestamp = status === 'MARKED' ? now.toISOString() : null;
      target.updatedAt = now.toISOString();
      memoryStore.set(target.mobile, target);
      saveLocalStore();
      return target;
    }
    throw new Error('Participant not found');
  }
}

export async function deleteParticipant(id: string) {
  initializeLocalStore();
  try {
    await withTimeout(
      prisma.participant.delete({
        where: { id },
      }),
      1800
    );
  } catch (err) {}

  for (const [key, value] of memoryStore.entries()) {
    if (value.id === id) {
      memoryStore.delete(key);
      saveLocalStore();
      return true;
    }
  }
  return false;
}
