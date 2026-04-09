import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import fs from 'fs';
import path from 'path';

export async function POST(request: Request) {
  try {
    const formData = await request.formData();
    const deviceId = formData.get('deviceId') as string;
    const name = formData.get('name') as string;
    const phone = formData.get('phone') as string;

    if (!deviceId) {
      return NextResponse.json({ error: 'Device ID is required' }, { status: 400 });
    }

    const user = await prisma.user.findUnique({
      where: { deviceId }
    });

    if (!user) {
      return NextResponse.json({ error: 'User not found' }, { status: 404 });
    }

    let avatarUrl = user.avatar;
    const avatarFile = formData.get('avatar') as File | null;

    if (avatarFile && avatarFile.size > 0) {
      const bytes = await avatarFile.arrayBuffer();
      const buffer = Buffer.from(bytes);

      const uploadDir = path.join(process.cwd(), 'public', 'uploads');
      if (!fs.existsSync(uploadDir)) {
        fs.mkdirSync(uploadDir, { recursive: true });
      }

      const fileName = `avatar-${user.id}-${Date.now()}.${avatarFile.name.split('.').pop() || 'jpg'}`;
      const filePath = path.join(uploadDir, fileName);

      fs.writeFileSync(filePath, buffer);
      avatarUrl = `/uploads/${fileName}`;
    }

    const updatedUser = await prisma.user.update({
      where: { deviceId },
      data: {
        name: name || user.name,
        phone: phone !== undefined ? phone : user.phone,
        avatar: avatarUrl
      }
    });

    return NextResponse.json({ 
      success: true, 
      user: { 
        name: updatedUser.name, 
        phone: updatedUser.phone,
        avatar: updatedUser.avatar 
      } 
    });
  } catch (error) {
    console.error('Failed to update profile:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
