import { prisma } from '@/lib/prisma';
import { NextResponse } from 'next/server';

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const deviceId = searchParams.get('deviceId');

  if (!deviceId) {
    return NextResponse.json({ error: 'Device ID required' }, { status: 400 });
  }

  try {
    const user = await prisma.user.findUnique({
      where: { deviceId }
    });

    if (user) {
      return NextResponse.json({ 
        registered: true, 
        user: { 
          id: user.id, 
          name: user.name, 
          role: user.jobRole,
          department: user.department 
        } 
      });
    }

    return NextResponse.json({ registered: false });
  } catch (error) {
    return NextResponse.json({ error: 'System error' }, { status: 500 });
  }
}
