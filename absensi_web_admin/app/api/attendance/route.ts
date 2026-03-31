import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { cosineSimilarity } from '@/lib/face';

export async function GET() {
  try {
    const attendances = await prisma.attendance.findMany({
      orderBy: { timestamp: 'desc' },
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
    const { userId, type, location, status, photo, embedding, latitude, longitude, deviceId } = data;
    
    // 1. Fetch User Data (Face Embedding)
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

    // 3. Face Verification (Threshold 0.8)
    if (user.faceEmbedding && embedding) {
      const storedEmb = JSON.parse(user.faceEmbedding);
      const similarity = cosineSimilarity(storedEmb, embedding);
      
      console.log(`Verification: User ${user.name}, Sim: ${similarity.toFixed(2)}`);

      if (similarity < 0.8) {
        return NextResponse.json({ 
          error: 'Face mismatch! Identity verification failed.', 
          similarity 
        }, { status: 401 });
      }
    } else {
      return NextResponse.json({ error: 'Verification data missing' }, { status: 400 });
    }

    // 4. Create attendance record
    const attendance = await prisma.attendance.create({
      data: {
        userId,
        type,         // 'CHECK_IN' or 'CHECK_OUT'
        location,
        status: status || 'ON_TIME',
        photo,
        latitude,
        longitude,
        deviceId
      },
    });
    
    return NextResponse.json(attendance, { status: 201 });
  } catch (error) {
    console.error(error);
    return NextResponse.json({ error: 'Failed to record attendance' }, { status: 500 });
  }
}
