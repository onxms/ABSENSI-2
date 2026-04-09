import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

export async function PATCH(
  request: Request,
  props: { params: Promise<{ id: string }> }
) {
  try {
    const { status } = await request.json(); // APPROVED or REJECTED
    const { id } = await props.params;

    const leave = await prisma.leaveRequest.update({
      where: { id: id },
      data: { status },
      include: { user: true }
    });
    
    const start = leave.startDate.toISOString().split('T')[0];
    const end = leave.endDate.toISOString().split('T')[0];
    const dateRange = start === end ? start : `${start} s/d ${end}`;

    // Notify user about the decision
    await prisma.notification.create({
      data: {
        userId: leave.userId,
        title: `Pengajuan ${leave.type === 'SICK' ? 'Sakit' : 'Izin'} ${status === 'APPROVED' ? 'Disetujui' : 'Ditolak'}`,
        message: `Pengajuan izin Anda untuk tanggal ${dateRange} telah ${status === 'APPROVED' ? 'disetujui' : 'ditolak'} oleh Admin.`,
        type: 'LEAVE_STATUS',
        payload: JSON.stringify({ leaveId: leave.id, status, startDate: start, endDate: end })
      }
    });

    return NextResponse.json(leave);
  } catch (error) {
    console.error(error);
    return NextResponse.json({ error: 'Failed to update leave status' }, { status: 500 });
  }
}

export async function DELETE(
  request: Request,
  props: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await props.params;
    await prisma.leaveRequest.delete({
      where: { id: id }
    });
    return NextResponse.json({ message: 'Leave request deleted' });
  } catch (error) {
    console.error(error);
    return NextResponse.json({ error: 'Failed to delete leave request' }, { status: 500 });
  }
}
