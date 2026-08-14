import { NextRequest, NextResponse } from 'next/server';
import { getParticipantsPaginated, upsertParticipant } from '@/lib/db';
import { bulkImportFromGoogleSheetText } from '@/lib/sheets-sync';

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const query = searchParams.get('q') || undefined;
    const status = searchParams.get('status') as 'ALL' | 'MARKED' | 'UNMARKED' | null;
    const page = parseInt(searchParams.get('page') || '1', 10);
    const limit = parseInt(searchParams.get('limit') || '50', 10);

    const result = await getParticipantsPaginated({
      page: isNaN(page) ? 1 : page,
      limit: isNaN(limit) ? 50 : limit,
      query,
      statusFilter: status || 'ALL',
    });

    return NextResponse.json({
      success: true,
      data: result.data,
      total: result.total,
      page: result.page,
      limit: result.limit,
      totalPages: result.totalPages,
      stats: result.stats,
    });
  } catch (err: any) {
    return NextResponse.json(
      { success: false, error: err.message || 'Failed to fetch participants' },
      { status: 500 }
    );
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
