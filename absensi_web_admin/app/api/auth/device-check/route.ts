import { prisma } from '@/lib/prisma';
import { NextResponse } from 'next/server';

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const deviceId = searchParams.get('deviceId');

  if (!deviceId) {
    return NextResponse.json({ error: 'Device ID required' }, { status: 400 });
  }

  try {
    // Get current local date in yyyy-MM-dd format properly
    const now = new Date();
    // Using simple approach to get local date components for the user's region
    const year = now.getFullYear();
    const month = String(now.getMonth() + 1).padStart(2, '0');
    const day = String(now.getDate()).padStart(2, '0');
    const dateStr = `${year}-${month}-${day}`;

    const user = await prisma.user.findUnique({
      where: { deviceId },
      include: {
        schedules: {
          where: {
            date: dateStr
          }
        }
      }
    });

    if (user) {
      return NextResponse.json({ 
        registered: true, 
        user: { 
          id: user.id, 
          name: user.name, 
          phone: user.phone,
          avatar: user.avatar,
          role: user.jobRole,
          department: user.department,
          leaveBalance: user.leaveBalance,
          currentShift: user.schedules[0]?.shift || 'OFF'
        } 
      });
    }

    return NextResponse.json({ registered: false });
  } catch (error) {
    return NextResponse.json({ error: 'System error' }, { status: 500 });
  }
}
