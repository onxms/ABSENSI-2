import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { writeFile } from 'node:fs/promises';
import { join } from 'node:path';

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const userId = searchParams.get('userId');

    const visits = await prisma.visit.findMany({
      where: userId ? { userId } : {},
      orderBy: { createdAt: 'desc' },
      include: { user: true },
    });
    return NextResponse.json(visits);
  } catch (error) {
    console.error(error);
    return NextResponse.json({ error: 'Failed to fetch visits' }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const formData = await request.formData();
    const userId = formData.get('userId') as string;
    const instansi = formData.get('instansi') as string;
    const pic = formData.get('pic') as string;
    const kegiatan = formData.get('kegiatan') as string;
    const kendala = formData.get('kendala') as string | null;
    const penyelesaian = formData.get('penyelesaian') as string | null;
    
    // Handle Multi-Document Structure
    const photoData: any = { masuk: [], keluar: [], documents: [] };
    
    // Process Masuk category (Fixed)
    const masukFiles = formData.getAll('photos_masuk') as File[];
    for (const file of masukFiles) {
      if (file.size > 0 && file.name) {
        const bytes = await file.arrayBuffer();
        const filename = `${Date.now()}-masuk-${file.name.replace(/\s+/g, '_')}`;
        const relPath = `/uploads/visits/${filename}`;
        const fullPath = join(process.cwd(), 'public', 'uploads', 'visits', filename);
        await writeFile(fullPath, Buffer.from(bytes));
        photoData.masuk.push(relPath);
      }
    }
    
    // Process Keluar category
    const keluarFiles = formData.getAll('photos_keluar') as File[];
    for (const file of keluarFiles) {
      if (file.size > 0 && file.name) {
        const bytes = await file.arrayBuffer();
        const filename = `${Date.now()}-keluar-${file.name.replace(/\s+/g, '_')}`;
        const relPath = `/uploads/visits/${filename}`;
        const fullPath = join(process.cwd(), 'public', 'uploads', 'visits', filename);
        await writeFile(fullPath, Buffer.from(bytes));
        photoData.keluar.push(relPath);
      }
    }

    // Process Document Sets (Perangkat, Cek, Perbaikan, Progres, Hasil indexed by docIdx)
    const docCategories = ['perangkat', 'cek', 'perbaikan', 'progres', 'hasil'];
    let docIdx = 0;
    while (formData.has(`photos_perangkat_${docIdx}`)) {
      const currentDoc: any = { perangkat: [], cek: [], perbaikan: [], progres: [], hasil: [] };
      for (const cat of docCategories) {
        const docFiles = formData.getAll(`photos_${cat}_${docIdx}`) as File[];
        for (const file of docFiles) {
          if (file.size > 0 && file.name) {
            const bytes = await file.arrayBuffer();
            const filename = `${Date.now()}-${cat}-${docIdx}-${file.name.replace(/\s+/g, '_')}`;
            const relPath = `/uploads/visits/${filename}`;
            const fullPath = join(process.cwd(), 'public', 'uploads', 'visits', filename);
            await writeFile(fullPath, Buffer.from(bytes));
            currentDoc[cat].push(relPath);
          }
        }
      }
      photoData.documents.push(currentDoc);
      docIdx++;
    }

    // Fallback if no indexed documents (old structure or single set)
    if (photoData.documents.length === 0) {
      const fallbackDoc: any = { perangkat: [], cek: [], perbaikan: [], progres: [], hasil: [] };
      let hadOldDocs = false;
      for (const cat of docCategories) {
        const files = formData.getAll(`photos_${cat}`) as File[];
        if (files.length > 0) hadOldDocs = true;
        for (const file of files) {
          if (file.size > 0 && file.name) {
             const bytes = await file.arrayBuffer();
             const filename = `${Date.now()}-${cat}-fb-${file.name.replace(/\s+/g, '_')}`;
             const relPath = `/uploads/visits/${filename}`;
             const fullPath = join(process.cwd(), 'public', 'uploads', 'visits', filename);
             await writeFile(fullPath, Buffer.from(bytes));
             fallbackDoc[cat].push(relPath);
          }
        }
      }
      if (hadOldDocs || photoData.masuk.length > 0) {
        photoData.documents.push(fallbackDoc);
      }
    }

    const latitude = formData.get('latitude') ? parseFloat(formData.get('latitude') as string) : null;
    const longitude = formData.get('longitude') ? parseFloat(formData.get('longitude') as string) : null;
    const additionalStaff = formData.get('additionalStaff') as string | null;

    const visit = await prisma.visit.create({
      data: {
        userId, instansi, pic, kegiatan, kendala, penyelesaian, latitude, longitude, additionalStaff,
        photos: JSON.stringify(photoData), // Store categorized object
      },
      include: { user: true }
    });

    // Notify Admins
    try {
      const admins = await prisma.user.findMany({
        where: { role: 'ADMIN' }
      });

      if (admins.length > 0) {
        await prisma.notification.createMany({
          data: admins.map(admin => ({
            userId: admin.id,
            title: 'Laporan Kunjungan Baru',
            message: `${visit.user.name} telah mengunggah laporan kunjungan ke ${instansi}.`,
            type: 'ADMIN_MESSAGE',
            payload: JSON.stringify({ visitId: visit.id })
          }))
        });
      }
    } catch (notifyError) {
      console.error('Failed to notify admins about visit:', notifyError);
    }

    return NextResponse.json(visit, { status: 201 });
  } catch (error) {
    console.error(error);
    return NextResponse.json({ error: 'Failed to upload visit' }, { status: 500 });
  }
}
