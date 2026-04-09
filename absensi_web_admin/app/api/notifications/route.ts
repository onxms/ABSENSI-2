import { PrismaClient } from '@prisma/client';
import { NextResponse } from 'next/server';
import { format, addHours, isBefore, isAfter, parseISO } from 'date-fns';

const prisma = new PrismaClient();

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const userId = searchParams.get('userId');

    if (!userId) {
      return NextResponse.json({ error: 'User ID required' }, { status: 400 });
    }

    // 1. Fetch persistent notifications from DB
    const dbNotifications = await prisma.notification.findMany({
      where: { userId },
      orderBy: { createdAt: 'desc' }
    });

    // 2. Generate dynamic Attendance Reminders
    // Today's schedule check
    const todayStr = format(new Date(), 'yyyy-MM-dd');
    const schedule = await prisma.schedule.findUnique({
      where: {
        userId_date: {
          userId,
          date: todayStr
        }
      }
    });

    const dynamicNotifications = [];

    if (schedule && ['P', 'S', 'M'].includes(schedule.shift)) {
       // Check if already checked in
       const attendance = await prisma.attendance.findUnique({
         where: {
           userId_date: {
             userId,
             date: todayStr
           }
         }
       });

       if (!attendance || !attendance.checkInTime) {
          // Define shift start times
          const shiftStarts: { [key: string]: string } = {
            'P': '07:30',
            'S': '15:30',
            'M': '23:30'
          };

          const startTimeStr = shiftStarts[schedule.shift];
          const startDateTime = parseISO(`${todayStr}T${startTimeStr}:00`);
          const reminderWindowStart = addHours(startDateTime, -1);
          
          const now = new Date();

          // If current time is within 1 hour before shift start
          if (isAfter(now, reminderWindowStart) && isBefore(now, startDateTime)) {
             dynamicNotifications.push({
               id: `reminder-${todayStr}`,
               title: 'Pengingat Absen',
               message: `Jadwal Shift ${schedule.shift} Anda akan dimulai jam ${startTimeStr}. Jangan lupa absen!`,
               type: 'SCHEDULE_REMINDER',
               isRead: false,
               createdAt: reminderWindowStart.toISOString()
             });
          }
       }
    }

    // Combine and return
    return NextResponse.json([...dynamicNotifications, ...dbNotifications]);
  } catch (error) {
    console.error('Error fetching notifications:', error);
    return NextResponse.json({ error: 'Failed to fetch notifications' }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { userId, recipientId, recipientType, title, message, type, data } = body;
    
    // Target ID can come from 'recipientId' (new) or 'userId' (old)
    const targetUserId = recipientId || userId;

    if (recipientType === 'ALL') {
      // Broadcast to all users
      const users = await prisma.user.findMany({
        select: { id: true }
      });

      const notifications = await prisma.notification.createMany({
        data: users.map(user => ({
          userId: user.id,
          title,
          message,
          type: type || 'ADMIN_MESSAGE',
          payload: data ? JSON.stringify(data) : null,
        }))
      });

      return NextResponse.json({ success: true, count: notifications.count });
    } else if (targetUserId) {
      // Send to individual user
      const notification = await prisma.notification.create({
        data: {
          userId: targetUserId,
          title,
          message,
          type: type || 'ADMIN_MESSAGE',
          payload: data ? JSON.stringify(data) : null,
        }
      });
      return NextResponse.json(notification);
    }

    return NextResponse.json({ error: 'Target recipient required' }, { status: 400 });
  } catch (error) {
    console.error('Notification creation failed:', error);
    return NextResponse.json({ error: 'Create failed' }, { status: 500 });
  }
}

export async function PATCH(request: Request) {
  try {
    const { id, action } = await request.json();
    
    if (id.startsWith('reminder-')) {
       return NextResponse.json({ success: true });
    }

    const notification = await prisma.notification.findUnique({
      where: { id },
      include: { user: true }
    });

    if (!notification) return NextResponse.json({ error: 'Not found' }, { status: 404 });

    if (action === 'APPROVE_SWAP' && notification.type === 'SCHEDULE_EXCHANGE' && notification.payload) {
      const { fromUserId, date } = JSON.parse(notification.payload);
      const toUserId = notification.userId;

      // 1. Get current schedules
      const fromSched = await prisma.schedule.findUnique({ 
        where: { userId_date: { userId: fromUserId, date } } 
      });
      const toSched = await prisma.schedule.findUnique({ 
        where: { userId_date: { userId: toUserId, date } } 
      });

      if (fromSched && toSched) {
        // 2. Perform Swap
        await prisma.$transaction([
          prisma.schedule.update({
            where: { id: fromSched.id },
            data: { shift: toSched.shift }
          }),
          prisma.schedule.update({
            where: { id: toSched.id },
            data: { shift: fromSched.shift }
          }),
          // 3. Mark as read
          prisma.notification.update({
            where: { id },
            data: { isRead: true }
          }),
          // 4. Notify Requester
          prisma.notification.create({
            data: {
              userId: fromUserId,
              title: 'Tukar Jadwal Disetujui',
              message: `Permintaan tukar jadwal Anda dengan ${notification.user?.name || 'rekan'} untuk tanggal ${date} telah disetujui.`,
              type: 'SCHEDULE_EXCHANGE',
            }
          })
        ]);
        
        // 5. Notify Admin (Optional, but good for tracking)
        const admin = await prisma.user.findFirst({ where: { role: 'ADMIN' } });
        if (admin) {
          await prisma.notification.create({
            data: {
              userId: admin.id,
              title: 'Laporan Pertukaran Jadwal',
              message: `Terjadi pertukaran jadwal antara ${fromUserId} dan ${toUserId} pada tanggal ${date}.`,
              type: 'ADMIN_MESSAGE',
            }
          });
        }

        return NextResponse.json({ success: true, message: 'Jadwal berhasil ditukar' });
      } else {
         return NextResponse.json({ error: 'Data jadwal tidak lengkap' }, { status: 400 });
      }
    }

    await prisma.notification.update({
      where: { id },
      data: { isRead: true }
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error(error);
    return NextResponse.json({ error: 'Update failed' }, { status: 500 });
  }
}

export async function DELETE(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const userId = searchParams.get('userId');
    const mode = searchParams.get('mode'); // 'ALL_READ' or 'SINGLE'
    const id = searchParams.get('id');

    if (mode === 'ALL_READ' && userId) {
      await prisma.notification.deleteMany({
        where: { userId, isRead: true }
      });
      return NextResponse.json({ success: true });
    }

    if (mode === 'SINGLE' && id) {
      if (id.startsWith('reminder-')) return NextResponse.json({ success: true });
      await prisma.notification.delete({
        where: { id }
      });
      return NextResponse.json({ success: true });
    }

    return NextResponse.json({ error: 'Invalid parameters' }, { status: 400 });
  } catch (error) {
    console.error('Delete notifications failed:', error);
    return NextResponse.json({ error: 'Delete failed' }, { status: 500 });
  }
}
