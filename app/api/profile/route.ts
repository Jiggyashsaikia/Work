import { NextResponse } from 'next/server';
import { z } from 'zod';
import { body, checkError, errorResponse, guardOrigin, identity } from '@/lib/security/api';
export async function POST(req: Request) {
  try {
    guardOrigin(req);
    const { db, user } = await identity();
    const input = z.object({ name: z.string().min(2).max(80) }).parse(await body(req));
    checkError((await db.from('profiles').update(input).eq('id', user.id)).error);
    return NextResponse.json(input);
  } catch (e) {
    return errorResponse(e);
  }
}
