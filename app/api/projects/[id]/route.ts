import { NextResponse } from 'next/server';
import { z } from 'zod';
import { checkError, errorResponse, guardOrigin, identity } from '@/lib/security/api';
export async function DELETE(req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    guardOrigin(req);
    const { id } = await params;
    z.uuid().parse(id);
    const { db } = await identity();
    checkError((await db.from('projects').delete().eq('id', id)).error);
    return NextResponse.json({ ok: true });
  } catch (e) {
    return errorResponse(e);
  }
}
