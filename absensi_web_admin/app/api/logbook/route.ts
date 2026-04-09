import { prisma } from '@/lib/prisma';
import { NextResponse } from 'next/server';

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const userId = searchParams.get('userId');
    const date = searchParams.get('date');

    const logbooks = await prisma.logbook.findMany({
      where: {
        ...(userId && { userId }),
        ...(date && { date }),
      },
      orderBy: { createdAt: 'desc' },
      include: { user: true },
    });
    return NextResponse.json(logbooks);
  } catch (error) {
    console.error('Fetch logbook error:', error);
    return NextResponse.json({ error: 'Failed to fetch logbook' }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const data = await request.json();
    const { userId, deskripsi, hasilKerja, kendala, durasi, photo, category, date } = data;

    if (!userId || !deskripsi || !hasilKerja) {
      return NextResponse.json({ error: 'Missing required fields (userId, deskripsi, hasilKerja)' }, { status: 400 });
    }

    const logbook = await prisma.logbook.upsert({
      where: {
        userId_date: {
          userId,
          date: date || new Date().toISOString().split('T')[0],
        }
      },
      update: {
        deskripsi,
        hasilKerja,
        kendala,
        durasi,
        photo,
        category,
      },
      create: {
        userId,
        deskripsi,
        hasilKerja,
        kendala,
        durasi,
        photo,
        category,
        date: date || new Date().toISOString().split('T')[0],
      },
      include: { user: true }
    });

    return NextResponse.json(logbook, { status: 201 });
  } catch (error) {
    console.error('Create logbook error:', error);
    return NextResponse.json({ error: 'Failed to create logbook' }, { status: 500 });
  }
}
