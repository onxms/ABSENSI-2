import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { writeFile } from 'node:fs/promises';
import { join } from 'node:path';

export async function DELETE(
  request: Request,
  props: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await props.params;

    const visit = await prisma.visit.findUnique({ where: { id } });
    if (!visit) return NextResponse.json({ error: 'Visit not found' }, { status: 404 });

    await prisma.visit.delete({
      where: { id }
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Delete visit failed:', error);
    return NextResponse.json({ error: 'Failed to delete visit' }, { status: 500 });
  }
}

export async function PATCH(
  request: Request,
  props: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await props.params;
    const contentType = request.headers.get('content-type') || '';
    
    let updateData: any = {};
    const existingVisit = await prisma.visit.findUnique({ where: { id } });
    if (!existingVisit) return NextResponse.json({ error: 'Visit not found' }, { status: 404 });

    if (contentType.includes('multipart/form-data')) {
      const formData = await request.formData();
      updateData = {
        instansi: formData.get('instansi') as string,
        pic: formData.get('pic') as string,
        kegiatan: formData.get('kegiatan') as string,
        kendala: formData.get('kendala') as string | null,
        penyelesaian: formData.get('penyelesaian') as string | null,
        latitude: formData.get('latitude') ? parseFloat(formData.get('latitude') as string) : null,
        longitude: formData.get('longitude') ? parseFloat(formData.get('longitude') as string) : null,
        additionalStaff: formData.get('additionalStaff') as string | null,
      };

      // Handle structured photo categories
      const photoData: any = JSON.parse(existingVisit.photos || '{"masuk":[], "keluar":[], "documents":[]}');
      let photosUpdated = false;

      // Handle category 'masuk'
      const masukFiles = formData.getAll('photos_masuk') as File[];
      if (masukFiles.length > 0 && masukFiles[0].size > 0) {
        photosUpdated = true;
        for (const file of masukFiles) {
          if (file.size > 0) {
            const bytes = await file.arrayBuffer();
            const filename = `${Date.now()}-masuk-${file.name.replace(/\s+/g, '_')}`;
            const relPath = `/uploads/visits/${filename}`;
            const fullPath = join(process.cwd(), 'public', 'uploads', 'visits', filename);
            await writeFile(fullPath, Buffer.from(bytes));
            photoData.masuk.push(relPath);
          }
        }
      }

      // Handle category 'keluar'
      const keluarFiles = formData.getAll('photos_keluar') as File[];
      if (keluarFiles.length > 0 && keluarFiles[0].size > 0) {
        photosUpdated = true;
        for (const file of keluarFiles) {
          if (file.size > 0) {
            const bytes = await file.arrayBuffer();
            const filename = `${Date.now()}-keluar-${file.name.replace(/\s+/g, '_')}`;
            const relPath = `/uploads/visits/${filename}`;
            const fullPath = join(process.cwd(), 'public', 'uploads', 'visits', filename);
            await writeFile(fullPath, Buffer.from(bytes));
            photoData.keluar.push(relPath);
          }
        }
      }

      // Handle document sets
      const docCategories = ['perangkat', 'cek', 'perbaikan', 'progres', 'hasil'];
      let docIdx = 0;
      while (formData.has(`photos_perangkat_${docIdx}`)) {
        photosUpdated = true;
        if (!photoData.documents[docIdx]) {
           photoData.documents[docIdx] = { perangkat: [], cek: [], perbaikan: [], progres: [], hasil: [] };
        }
        for (const cat of docCategories) {
          const files = formData.getAll(`photos_${cat}_${docIdx}`) as File[];
          for (const file of files) {
            if (file.size > 0) {
              const bytes = await file.arrayBuffer();
              const filename = `${Date.now()}-${cat}-${docIdx}-${file.name.replace(/\s+/g, '_')}`;
              const relPath = `/uploads/visits/${filename}`;
              const fullPath = join(process.cwd(), 'public', 'uploads', 'visits', filename);
              await writeFile(fullPath, Buffer.from(bytes));
              photoData.documents[docIdx][cat].push(relPath);
            }
          }
        }
        docIdx++;
      }

      // Use photoStructure if provided and no files were uploaded (to handle deletions)
      const photoStructure = formData.get('photoStructure') as string;
      if (photoStructure) {
        const clientPhotos = JSON.parse(photoStructure);
        // We sync paths that were kept by the client (starting with /uploads/)
        photoData.masuk = clientPhotos.masuk.filter((p: string) => p.startsWith('/uploads/'));
        photoData.keluar = clientPhotos.keluar?.filter((p: string) => p.startsWith('/uploads/')) || [];
        photoData.documents = clientPhotos.documents.map((doc: any) => {
           const syncedDoc: any = {};
           Object.keys(doc).forEach(cat => {
              syncedDoc[cat] = doc[cat].filter((p: string) => p.startsWith('/uploads/'));
           });
           return syncedDoc;
        });
        photosUpdated = true;
      }

      if (photosUpdated) {
        updateData.photos = JSON.stringify(photoData);
      }
    } else {
      const body = await request.json();
      updateData = body;
    }

    const visit = await prisma.visit.update({
      where: { id },
      data: updateData,
      include: { user: true }
    });

    return NextResponse.json(visit);
  } catch (error) {
    console.error('Update visit failed:', error);
    return NextResponse.json({ error: 'Failed to update visit' }, { status: 500 });
  }
}
