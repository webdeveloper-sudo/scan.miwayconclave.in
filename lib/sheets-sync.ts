import { ParticipantData, getParticipants, upsertParticipant } from './db';
import { parseGoogleSheetRow } from './sheet-parser';
import { google } from 'googleapis';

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
        email: parsed.email || undefined,
        organization: parsed.organization || undefined,
        designation: parsed.designation || undefined,
        customFields: parsed.customFields || undefined,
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

/**
 * Syncs the database directly with the live Google Sheet using Service Account credentials.
 */
export async function syncWithGoogleSheet(): Promise<SyncResult> {
  const sheetId = process.env.GOOGLE_SHEET_ID;
  const clientEmail = process.env.GOOGLE_CLIENT_EMAIL;
  let privateKey = process.env.GOOGLE_PRIVATE_KEY;

  if (!sheetId) {
    return {
      success: false,
      importedCount: 0,
      updatedCount: 0,
      message: 'GOOGLE_SHEET_ID is not configured in .env',
    };
  }

  if (!clientEmail || !privateKey) {
    return {
      success: false,
      importedCount: 0,
      updatedCount: 0,
      message: 'Google Sheets Service Account credentials (GOOGLE_CLIENT_EMAIL or GOOGLE_PRIVATE_KEY) are not configured in .env',
    };
  }

  try {
    // Standard service accounts might have raw newlines in string format
    privateKey = privateKey.replace(/\\n/g, '\n');

    const auth = new google.auth.JWT({
      email: clientEmail,
      key: privateKey,
      scopes: ['https://www.googleapis.com/auth/spreadsheets.readonly'],
    });

    const sheets = google.sheets({ version: 'v4', auth });

    const response = await sheets.spreadsheets.values.get({
      spreadsheetId: sheetId,
      range: 'A:Z',
    });

    const rows = response.data.values;
    if (!rows || rows.length === 0) {
      return {
        success: false,
        importedCount: 0,
        updatedCount: 0,
        message: 'No data found in the spreadsheet.',
      };
    }

    let importedCount = 0;
    const errors: string[] = [];

    // Deduce header row
    const firstRowJoined = rows[0].join(' ').toLowerCase();
    const hasHeader = firstRowJoined.includes('name') || firstRowJoined.includes('phone') || firstRowJoined.includes('mobile') || firstRowJoined.includes('email');
    const startIndex = hasHeader ? 1 : 0;

    for (let i = startIndex; i < rows.length; i++) {
      const row = rows[i];
      const line = row.join('\t');
      const parsed = parseGoogleSheetRow(line);

      if (!parsed.name && !parsed.mobile) {
        continue;
      }

      if (!parsed.mobile || parsed.mobile.length < 5) {
        errors.push(`Row ${i + 1}: Skipping "${parsed.name || line}" due to missing or invalid mobile number`);
        continue;
      }

      try {
        await upsertParticipant({
          name: parsed.name || 'Participant',
          mobile: parsed.mobile,
          email: parsed.email || undefined,
          organization: parsed.organization || undefined,
          designation: parsed.designation || undefined,
          customFields: parsed.customFields || undefined,
        });
        importedCount++;
      } catch (err: any) {
        errors.push(`Row ${i + 1}: Failed to import - ${err.message || 'Database error'}`);
      }
    }

    return {
      success: true,
      importedCount,
      updatedCount: 0,
      message: `Successfully synced ${importedCount} participants directly from the live Google Sheet!`,
      errors: errors.length > 0 ? errors : undefined,
    };
  } catch (err: any) {
    return {
      success: false,
      importedCount: 0,
      updatedCount: 0,
      message: `Google Sheets API Error: ${err.message || 'Unknown error'}. Make sure your sheet is shared with the service account email.`,
    };
  }
}
