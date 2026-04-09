import { prisma } from '@/lib/prisma';
import { NextResponse } from 'next/server';

export async function POST() {
  try {
    // This is a destructive action, usually restricted to admins.
    // Assuming the user is admin for this dev task.
    await prisma.attendance.deleteMany({});
    
    return NextResponse.json({ message: 'Attendance records reset successfully' });
  } catch (error) {
    console.error('Reset attendance failed:', error);
    return NextResponse.json({ error: 'Failed to reset attendance' }, { status: 500 });
  }
}
