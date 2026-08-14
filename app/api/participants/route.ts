import { NextRequest, NextResponse } from 'next/server';
import { getParticipants, upsertParticipant } from '@/lib/db';
import { bulkImportFromGoogleSheetText } from '@/lib/sheets-sync';

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const query = searchParams.get('q') || undefined;
    const status = searchParams.get('status') as 'ALL' | 'MARKED' | 'UNMARKED' | null;

    const participants = await getParticipants(query, status || 'ALL');
    return NextResponse.json({ success: true, data: participants, total: participants.length });
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err.message || 'Failed to fetch participants' }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();

    // Mode 1: Bulk import from Google Sheet text block
    if (body.rawSheetContent) {
      const syncResult = await bulkImportFromGoogleSheetText(body.rawSheetContent);
      return NextResponse.json(syncResult);
    }

    // Mode 2: Single Participant creation/update
    const { name, mobile, email, organization, designation, customFields } = body;

    if (!name || !mobile) {
      return NextResponse.json({ success: false, error: 'Name and Mobile number are required.' }, { status: 400 });
    }

    const participant = await upsertParticipant({
      name,
      mobile,
      email,
      organization,
      designation,
      customFields,
    });

    return NextResponse.json({
      success: true,
      data: participant,
      message: 'Participant created/updated successfully.',
    });
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err.message || 'Failed to process request' }, { status: 500 });
  }
}
