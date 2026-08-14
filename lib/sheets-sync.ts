import { ParticipantData, getParticipants, upsertParticipant } from './db';
import { parseGoogleSheetRow } from './sheet-parser';

export interface SyncResult {
  success: boolean;
  importedCount: number;
  updatedCount: number;
  message: string;
  errors?: string[];
}

/**
 * Parses multi-line pasted Google Sheet dataset into multiple participants
 */
export async function bulkImportFromGoogleSheetText(rawSheetContent: string): Promise<SyncResult> {
  if (!rawSheetContent || !rawSheetContent.trim()) {
    return {
      success: false,
      importedCount: 0,
      updatedCount: 0,
      message: 'Sheet data content is empty',
    };
  }

  const lines = rawSheetContent.split(/\r?\n/).filter((line) => line.trim().length > 0);
  let importedCount = 0;
  let updatedCount = 0;
  const errors: string[] = [];

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    const parsed = parseGoogleSheetRow(line);

    if (!parsed.name && !parsed.mobile) {
      continue; // Skip headers or empty lines
    }

    if (!parsed.mobile || parsed.mobile.length < 5) {
      errors.push(`Line ${i + 1}: Skipping "${parsed.name || line}" due to missing or invalid mobile number`);
      continue;
    }

    try {
      await upsertParticipant({
        name: parsed.name || 'Participant',
        mobile: parsed.mobile,
        email: parsed.email,
        organization: parsed.organization,
        designation: parsed.designation,
      });
      importedCount++;
    } catch (err: any) {
      errors.push(`Line ${i + 1}: Failed to import - ${err.message || 'Database error'}`);
    }
  }

  return {
    success: true,
    importedCount,
    updatedCount,
    message: `Successfully processed ${importedCount} participants from Google Sheet data.`,
    errors: errors.length > 0 ? errors : undefined,
  };
}

/**
 * Generates CSV string for exporting current participants database
 */
export async function exportParticipantsToCSV(): Promise<string> {
  const participants = await getParticipants();

  const headers = [
    'Participant ID',
    'Name',
    'Mobile',
    'Email',
    'Organization',
    'Designation',
    'Attendance Status',
    'Attendance Timestamp',
    'QR Token Pass',
    'Registered At',
  ];

  const csvRows = [headers.join(',')];

  for (const p of participants) {
    const row = [
      `"${p.id || ''}"`,
      `"${(p.name || '').replace(/"/g, '""')}"`,
      `"${(p.mobile || '').replace(/"/g, '""')}"`,
      `"${(p.email || '').replace(/"/g, '""')}"`,
      `"${(p.organization || '').replace(/"/g, '""')}"`,
      `"${(p.designation || '').replace(/"/g, '""')}"`,
      `"${p.attendanceStatus || 'UNMARKED'}"`,
      `"${p.attendanceTimestamp ? new Date(p.attendanceTimestamp).toISOString() : ''}"`,
      `"${p.qrToken || ''}"`,
      `"${p.createdAt ? new Date(p.createdAt).toISOString() : ''}"`,
    ];
    csvRows.push(row.join(','));
  }

  return csvRows.join('\n');
}
