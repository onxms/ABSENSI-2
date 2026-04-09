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

    // Ensure email is lowercase for matching
    const searchEmail = email.toLowerCase();
    
    // Check if user exists in the admin database
    let user = await prisma.user.findUnique({ 
      where: { email: searchEmail } 
    });

    if (!user) {
      return NextResponse.json({ error: 'Data karyawan tidak ditemukan. Silakan hubungi Admin untuk didaftarkan terlebih dahulu.' }, { status: 404 });
    }

    if (user.deviceId) {
      return NextResponse.json({ error: 'Karyawan ini sudah memiliki perangkat terdaftar.' }, { status: 403 });
    }
    
    // Link device and face info to existing user
    user = await prisma.user.update({
      where: { id: user.id },
      data: {
        deviceId,
        faceEmbedding: JSON.stringify(faceEmbedding)
      }
    });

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
