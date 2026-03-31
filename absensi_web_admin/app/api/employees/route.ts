import { prisma } from '@/lib/prisma';
import { NextResponse } from 'next/server';

export async function GET() {
  try {
    const users = await prisma.user.findMany({
       where: { role: 'STAFF' },
       orderBy: { createdAt: 'desc' }
    });
    return NextResponse.json(users);
  } catch (error) {
    return NextResponse.json({ error: 'Failed to fetch employees' }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const data = await req.json();
    const user = await prisma.user.create({
      data: {
        name: data.name,
        email: data.email,
        password: 'password123',
        role: 'STAFF',
        avatar: data.avatar,
        phone: data.phone,
        department: data.department,
        jobRole: data.role, // Mapping "role" from UI to "jobRole" in DB
        joinDate: data.joinDate,
      }
    });
    return NextResponse.json(user);
  } catch (error) {
    return NextResponse.json({ error: 'Failed to create employee' }, { status: 500 });
  }
}

export async function PATCH(req: Request) {
  try {
    const data = await req.json();
    const user = await prisma.user.update({
      where: { id: data.id },
      data: {
        name: data.name,
        email: data.email,
        avatar: data.avatar,
        phone: data.phone,
        department: data.department,
        jobRole: data.role,
        joinDate: data.joinDate,
      }
    });
    return NextResponse.json(user);
  } catch (error) {
    console.error('PATCH error:', error);
    return NextResponse.json({ error: 'Failed to update employee' }, { status: 500 });
  }
}

export async function DELETE(req: Request) {
  try {
    const { id } = await req.json();
    console.log('API: Deleting user ID:', id);
    if (!id) throw new Error('ID is required');
    await prisma.user.delete({ where: { id } });
    return NextResponse.json({ success: true });
  } catch (error: any) {
    console.error('API: Delete failed:', error.message);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
