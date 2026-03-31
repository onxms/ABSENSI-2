import { prisma } from '@/lib/prisma';
import { NextResponse } from 'next/server';
import { format } from 'date-fns';

export async function GET() {
  try {
    const attendances = await prisma.attendance.findMany({
      orderBy: { timestamp: 'desc' },
      include: { user: true },
    });

    const headers = ['Nama Karyawan', 'Tipe', 'Waktu', 'Tanggal', 'Lokasi', 'Status'];
    const rows = attendances.map(item => [
      item.user.name,
      item.type === 'CHECK_IN' ? 'Check In' : 'Check Out',
      format(item.timestamp, 'HH:mm'),
      format(item.timestamp, 'yyyy-MM-dd'),
      item.location || 'N/A',
      item.status === 'ON_TIME' ? 'Tepat Waktu' : 'Terlambat'
    ]);

    const csvContent = [
      headers.join(','),
      ...rows.map(r => r.join(','))
    ].join('\n');

    return new NextResponse(csvContent, {
      headers: {
        'Content-Type': 'text/csv',
        'Content-Disposition': `attachment; filename=Rekap_Absensi_${format(new Date(), 'yyyy-MM-dd')}.csv`,
      },
    });
  } catch (error) {
    console.error('Export error:', error);
    return NextResponse.json({ error: 'Failed to export attendance' }, { status: 500 });
  }
}
