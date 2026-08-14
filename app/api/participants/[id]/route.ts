import { NextRequest, NextResponse } from 'next/server';
import { setAttendanceStatus, deleteParticipant, getParticipantById } from '@/lib/db';

export async function GET(req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const { id } = params;
    const participant = await getParticipantById(id);

    if (!participant) {
      return NextResponse.json({ success: false, error: 'Participant not found' }, { status: 404 });
    }

    return NextResponse.json({ success: true, data: participant });
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}

export async function PUT(req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const { id } = params;
    const body = await req.json();

    if (body.attendanceStatus) {
      const updated = await setAttendanceStatus(id, body.attendanceStatus);
      return NextResponse.json({
        success: true,
        data: updated,
        message: `Attendance updated to ${body.attendanceStatus}`,
      });
    }

    return NextResponse.json({ success: false, error: 'No update payload provided' }, { status: 400 });
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err.message || 'Failed to update participant' }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const { id } = params;
    const deleted = await deleteParticipant(id);

    if (!deleted) {
      return NextResponse.json({ success: false, error: 'Participant not found' }, { status: 404 });
    }

    return NextResponse.json({ success: true, message: 'Participant deleted successfully.' });
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err.message || 'Failed to delete participant' }, { status: 500 });
  }
}
