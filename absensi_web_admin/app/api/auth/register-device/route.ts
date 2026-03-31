import { prisma } from '@/lib/prisma';
import { NextResponse } from 'next/server';

export async function POST(req: Request) {
  try {
    const { name, email, deviceId, faceEmbedding } = await req.json();

    if (!name || !email || !deviceId || !faceEmbedding) {
      return NextResponse.json({ error: 'Missing required fields' }, { status: 400 });
    }

    // Check if device already registered
    const existingDevice = await prisma.user.findUnique({ where: { deviceId } });
    if (existingDevice) {
      return NextResponse.json({ error: 'Device already registered to another employee' }, { status: 403 });
    }

    // Check if email already exists
    let user = await prisma.user.findUnique({ where: { email } });

    if (user) {
      if (user.deviceId) {
        return NextResponse.json({ error: 'User already has a registered device' }, { status: 403 });
      }
      
      // Link device and face info to existing user
      user = await prisma.user.update({
        where: { id: user.id },
        data: {
          deviceId,
          faceEmbedding: JSON.stringify(faceEmbedding)
        }
      });
    } else {
      // Create new user (temporary for demo/registration)
      user = await prisma.user.create({
        data: {
          name,
          email,
          password: 'password_registered_via_mobile',
          deviceId,
          faceEmbedding: JSON.stringify(faceEmbedding),
          role: 'STAFF'
        }
      });
    }

    return NextResponse.json({ 
      success: true, 
      user: { 
        id: user.id, 
        name: user.name, 
        role: user.jobRole,
        department: user.department 
      } 
    });
  } catch (error) {
    console.error('Registration failed:', error);
    return NextResponse.json({ error: 'System error during registration' }, { status: 500 });
  }
}
