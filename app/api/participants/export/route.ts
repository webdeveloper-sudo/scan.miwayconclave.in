import { NextRequest, NextResponse } from 'next/server';
import { exportParticipantsToCSV } from '@/lib/sheets-sync';

export async function GET(req: NextRequest) {
  try {
    const csvContent = await exportParticipantsToCSV();

    return new NextResponse(csvContent, {
      status: 200,
      headers: {
        'Content-Type': 'text/csv; charset=utf-8',
        'Content-Disposition': `attachment; filename="event_participants_attendance_${Date.now()}.csv"`,
      },
    });
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}
