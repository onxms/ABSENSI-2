import { PrismaClient } from '@prisma/client';
import { NextResponse } from 'next/server';

const prisma = new PrismaClient();

export async function GET() {
  try {
    const schedules = await prisma.user.findMany({
      where: {
        role: 'STAFF'
      },
      select: {
        id: true,
        name: true,
        leaveBalance: true,
        schedules: {
          select: {
            date: true,
            shift: true
          }
        }
      },
      orderBy: {
        name: 'asc'
      }
    });

    // Transform to the format expected by the frontend
    const formattedSchedules = schedules.map((staff: any) => {
      const shiftMap: { [key: string]: string } = {};
      staff.schedules.forEach((s: any) => {
        shiftMap[s.date] = s.shift;
      });

      return {
        id: staff.id,
        name: staff.name,
        leaveBalance: staff.leaveBalance,
        shifts: shiftMap
      };
    });

    return NextResponse.json(formattedSchedules);
  } catch (error) {
    console.error('Error fetching schedules:', error);
    return NextResponse.json({ error: 'Failed to fetch schedules' }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { schedules, leaveBalances } = body; // schedules: { userId, date, shift }[], leaveBalances: { userId, balance }[]

    if (!Array.isArray(schedules) && !Array.isArray(leaveBalances)) {
      return NextResponse.json({ error: 'Invalid data format' }, { status: 400 });
    }

    // Use a transaction to ensure all updates are successful
    await prisma.$transaction(async (tx) => {
      // Update schedules
      if (Array.isArray(schedules)) {
        for (const item of schedules) {
          await tx.schedule.upsert({
            where: {
              userId_date: {
                userId: item.userId,
                date: item.date
              }
            },
            update: {
              shift: item.shift
            },
            create: {
              userId: item.userId,
              date: item.date,
              shift: item.shift
            }
          });
        }
      }

      // Update leave balances
      if (Array.isArray(leaveBalances)) {
        for (const item of leaveBalances) {
          await tx.user.update({
            where: { id: item.userId },
            data: { leaveBalance: item.balance }
          });
        }
      }
    });

    return NextResponse.json({ message: 'Schedules updated successfully' });
  } catch (error) {
    console.error('Error updating schedules:', error);
    return NextResponse.json({ error: 'Failed to update schedules' }, { status: 500 });
  }
}
