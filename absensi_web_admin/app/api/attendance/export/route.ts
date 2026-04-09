import { prisma } from '@/lib/prisma';
import { NextResponse } from 'next/server';
import { format } from 'date-fns';

export async function GET() {
  try {
    const attendances = await prisma.attendance.findMany({
      orderBy: { date: 'desc' },
      include: { user: true },
    });

    const headers = ['Nama Karyawan', 'Tanggal', 'Check In', 'Status In', 'Check Out', 'Status Out', 'Lokasi'];
    const rows = attendances.map(item => [
      item.user.name,
      item.date,
      item.checkInTime ? format(new Date(item.checkInTime), 'HH:mm') : '-',
      item.checkInStatus === 'ON_TIME' ? 'Tepat Waktu' : 'Terlambat',
      item.checkOutTime ? format(new Date(item.checkOutTime), 'HH:mm') : '-',
      item.checkOutTime ? (item.checkOutStatus === 'ON_TIME' ? 'Tepat Waktu' : 'Terlambat') : '-',
      (item.checkOutLocation || item.checkInLocation || 'N/A').replace(/,/g, ' ')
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
