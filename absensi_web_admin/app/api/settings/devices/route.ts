import { prisma } from '@/lib/prisma';
import { NextResponse } from 'next/server';

// Get all users with their device info
export async function GET() {
  try {
    const users = await prisma.user.findMany({
      select: {
        id: true,
        name: true,
        email: true,
        deviceId: true,
        jobRole: true,
        department: true,
        avatar: true,
      },
      orderBy: {
        name: 'asc',
      },
    });
    return NextResponse.json(users);
  } catch (error) {
    return NextResponse.json({ error: 'Failed to fetch devices' }, { status: 500 });
  }
}

// Update device ID for a user
export async function PATCH(req: Request) {
  try {
    const { userId, deviceId } = await req.json();
    
    if (!userId) {
      return NextResponse.json({ error: 'User ID required' }, { status: 400 });
    }

    // If deviceId is provided, it's an update. If null/missing, it's a reset.
    const updatedUser = await prisma.user.update({
      where: { id: userId },
      data: { 
        deviceId: deviceId === undefined ? null : deviceId,
        // Reset face embedding only on full reset (deviceId: null)
        ...(deviceId === null || deviceId === undefined ? { faceEmbedding: null } : {})
      },
    });

    return NextResponse.json({ message: 'Device updated successful', user: updatedUser });
  } catch (error) {
    return NextResponse.json({ error: 'Failed to update device' }, { status: 500 });
  }
}
