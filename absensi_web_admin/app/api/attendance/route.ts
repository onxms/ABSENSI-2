import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { cosineSimilarity } from '@/lib/face';
import fs from 'fs';
import path from 'path';

// Office Location and Geofencing (50m radius)
const OFFICE_LAT = -8.57088489329079;
const OFFICE_LNG = 116.08176861336148;
const ALLOWED_RADIUS_METERS = 50;

function calculateDistance(lat1: number, lon1: number, lat2: number, lon2: number) {
  const R = 6371e3; // Earth radius in meters
  const φ1 = lat1 * Math.PI / 180;
  const φ2 = lat2 * Math.PI / 180;
  const Δφ = (lat2 - lat1) * Math.PI / 180;
  const Δλ = (lon2 - lon1) * Math.PI / 180;

  const a = Math.sin(Δφ / 2) * Math.sin(Δφ / 2) +
            Math.cos(φ1) * Math.cos(φ2) *
            Math.sin(Δλ / 2) * Math.sin(Δλ / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));

  return R * c; // Distance in meters
}

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const userId = searchParams.get('userId');

    const attendances = await prisma.attendance.findMany({
      where: userId ? { userId } : {},
      orderBy: { date: 'desc' },
      include: { user: true },
    });
    return NextResponse.json(attendances);
  } catch (error) {
    return NextResponse.json({ error: 'Failed to fetch attendance' }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const data = await request.json();
    const { userId, type, location, status, photo, embedding, latitude, longitude, deviceId, checkOutReason } = data;
    
    // 0. Date normalization
    const today = new Date().toISOString().split('T')[0];

    // 1. Fetch User Data
    const user = await prisma.user.findUnique({
      where: { id: userId }
    });

    if (!user) {
      return NextResponse.json({ error: 'User not found' }, { status: 404 });
    }

    // 2. Validate Device
    if (user.deviceId !== deviceId) {
       return NextResponse.json({ error: 'Invalid device used' }, { status: 403 });
    }

    // 3. Validate Location (Geofencing)
    const distance = calculateDistance(latitude, longitude, OFFICE_LAT, OFFICE_LNG);
    
    // Logic: CHECK_IN must be within radius. CHECK_OUT allowed outside IF reason is provided.
    if (distance > ALLOWED_RADIUS_METERS) {
      if (type === 'CHECK_IN') {
        return NextResponse.json({ 
          error: `Absen masuk wajib di area kantor (${Math.round(distance)}m).`, 
          distance 
        }, { status: 403 });
      } else {
        // For CHECK_OUT, we check if reason is provided
        if (!checkOutReason) {
          return NextResponse.json({ 
            error: `Absen pulang di luar area kantor wajib menyertakan alasan.`, 
            distance,
            requiresReason: true
          }, { status: 403 });
        }
      }
    }

    // 4. Face Verification
    // ... rest of logic
    if (user.faceEmbedding && embedding) {
      const storedEmb = JSON.parse(user.faceEmbedding);
      const similarity = cosineSimilarity(storedEmb, embedding);
      
      if (similarity < 0.55) {
        return NextResponse.json({ 
          error: 'Verifikasi Wajah Gagal.', 
          similarity: similarity.toFixed(2) 
        }, { status: 401 });
      }
    } else {
      return NextResponse.json({ error: 'Verification data missing' }, { status: 400 });
    }

    // Process photo
    let photoUrl = photo;
    if (photo && typeof photo === 'string' && photo.startsWith('data:image')) {
      const base64Data = photo.replace(/^data:image\/\w+;base64,/, "");
      const uploadDir = path.join(process.cwd(), 'public', 'uploads');
      if (!fs.existsSync(uploadDir)) fs.mkdirSync(uploadDir, { recursive: true });
      const fileName = `attendance-${userId}-${Date.now()}.jpg`;
      const filePath = path.join(uploadDir, fileName);
      fs.writeFileSync(filePath, base64Data, 'base64');
      photoUrl = `/uploads/${fileName}`;
    }

    // 5. Single Record Logic
    let attendance;
    const existing = await prisma.attendance.findUnique({
      where: {
        userId_date: { userId, date: today }
      }
    });

    if (type === 'CHECK_IN') {
      if (existing) {
        return NextResponse.json({ error: 'Anda sudah presensi masuk hari ini' }, { status: 400 });
      }
      attendance = await prisma.attendance.create({
        data: {
          userId,
          date: today,
          checkInTime: new Date(),
          checkInLocation: location || 'Markas Besar Nustech',
          checkInStatus: status || 'ON_TIME',
          checkInPhoto: photoUrl,
          checkInLat: latitude,
          checkInLong: longitude,
          deviceId
        }
      });
    } else {
      // CHECK_OUT
      if (!existing) {
        attendance = await prisma.attendance.create({
          data: {
            userId,
            date: today,
            checkOutTime: new Date(),
            checkOutLocation: location || 'Markas Besar Nustech',
            checkOutStatus: status || 'ON_TIME',
            checkOutPhoto: photoUrl,
            checkOutLat: latitude,
            checkOutLong: longitude,
            checkOutReason: checkOutReason || null,
            deviceId
          }
        });
      } else {
        if (existing.checkOutTime) {
          return NextResponse.json({ error: 'Anda sudah presensi pulang hari ini' }, { status: 400 });
        }
        attendance = await prisma.attendance.update({
          where: { id: existing.id },
          data: {
            checkOutTime: new Date(),
            checkOutLocation: location || 'Markas Besar Nustech',
            checkOutStatus: status || 'ON_TIME',
            checkOutPhoto: photoUrl,
            checkOutLat: latitude,
            checkOutLong: longitude,
            checkOutReason: checkOutReason || null,
          }
        });
      }
    }
    
    // Notifications for lateness
    if (status === 'LATE') {
      try {
        const admins = await prisma.user.findMany({ where: { role: 'ADMIN' } });
        await prisma.notification.createMany({
          data: admins.map(admin => ({
            userId: admin.id,
            title: 'Keterlambatan',
            message: `${user.name} terlambat pada ${type === 'CHECK_IN' ? 'Check In' : 'Check Out'}.`,
            type: 'ADMIN_MESSAGE',
          }))
        });
      } catch (e) {}
    }
    
    return NextResponse.json(attendance, { status: 201 });
  } catch (error) {
    console.error(error);
    return NextResponse.json({ error: 'Failed to record attendance' }, { status: 500 });
  }
}
