import { NextRequest, NextResponse } from 'next/server';
import { syncWithGoogleSheet } from '@/lib/sheets-sync';

export async function POST(req: NextRequest) {
  try {
    const result = await syncWithGoogleSheet();
    return NextResponse.json(result);
  } catch (err: any) {
    return NextResponse.json(
      {
        success: false,
        importedCount: 0,
        updatedCount: 0,
        message: err.message || 'Failed to sync with Google Sheet',
      },
      { status: 500 }
    );
  }
}
