import { NextRequest, NextResponse } from 'next/server';
import { scanAndMarkAttendance } from '@/lib/db';

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { qrToken, scannedBy } = body;

    if (!qrToken || typeof qrToken !== 'string') {
      return NextResponse.json({ success: false, error: 'QR Pass Token is required' }, { status: 400 });
    }

    const result = await scanAndMarkAttendance(qrToken.trim(), scannedBy);

    if (!result.success) {
      return NextResponse.json({ success: false, error: result.error }, { status: 404 });
    }

    return NextResponse.json({
      success: true,
      status: result.status, // 'MARKED' | 'ALREADY_MARKED'
      participant: result.participant,
      message: result.message,
    });
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err.message || 'Server error during QR scan' }, { status: 500 });
  }
}
