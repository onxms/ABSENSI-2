import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

export async function GET() {
  try {
    const leaves = await prisma.leaveRequest.findMany({
      orderBy: { createdAt: 'desc' },
      include: { user: true },
    });
    return NextResponse.json(leaves);
  } catch (error) {
    return NextResponse.json({ error: 'Failed to fetch leaves' }, { status: 500 });
  }
}

import { writeFile } from 'node:fs/promises';
import { join } from 'node:path';

export async function POST(request: Request) {
  try {
    const formData = await request.formData();
    const userId = formData.get('userId') as string;
    const type = formData.get('type') as string;
    const startDate = formData.get('startDate') as string;
    const endDate = formData.get('endDate') as string;
    const reason = formData.get('reason') as string;
    const checkInTime = formData.get('checkInTime') as string | null;
    const file = formData.get('attachment') as File | null;

    if (type === 'SICK' || type === 'Sakit') {
      const start = new Date(startDate);
      const end = new Date(endDate);
      const diffTime = Math.abs(end.getTime() - start.getTime());
      const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24)) + 1;
      
      if (diffDays > 3) {
        return NextResponse.json({ error: 'Izin sakit maksimal diperbolehkan 3 hari.' }, { status: 400 });
      }
    }

    let attachmentPath = null;
    if (file && file.size > 0) {
      const bytes = await file.arrayBuffer();
      const buffer = Buffer.from(bytes);
      
      const filename = `${Date.now()}-${file.name.replace(/\s+/g, '_')}`;
      const relativePath = `/uploads/leaves/${filename}`;
      const fullPath = join(process.cwd(), 'public', 'uploads', 'leaves', filename);
      
      await writeFile(fullPath, buffer);
      attachmentPath = relativePath;
    }
    
    const leave = await prisma.leaveRequest.create({
      data: {
        userId,
        type, 
        startDate: new Date(startDate),
        endDate: new Date(endDate),
        reason,
        attachment: attachmentPath,
        status: 'PENDING',
        checkInTime: checkInTime ? new Date(checkInTime) : null,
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
            title: 'Pengajuan Izin Baru',
            message: `${leave.user.name} mengajukan izin ${type === 'SICK' ? 'Sakit' : type === 'LEAVE' ? 'Cuti' : 'Izin'} dari ${startDate} sampai ${endDate}.`,
            type: 'ADMIN_MESSAGE',
            payload: JSON.stringify({ leaveId: leave.id })
          }))
        });
      }
    } catch (notifyError) {
      console.error('Failed to notify admins:', notifyError);
    }
    
    return NextResponse.json(leave, { status: 201 });
  } catch (error) {
    console.error(error);
    return NextResponse.json({ error: 'Failed to submit leave request' }, { status: 500 });
  }
}
