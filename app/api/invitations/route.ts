import { NextResponse } from 'next/server';
import { z } from 'zod';
import {
  body,
  checkError,
  errorResponse,
  guardOrigin,
  identity,
  HttpError,
} from '@/lib/security/api';
export async function GET() {
  try {
    const { db } = await identity();
    const { data, error } = await db
      .from('invitations')
      .select('*')
      .order('created_at', { ascending: false });
    checkError(error);
    return NextResponse.json(data);
  } catch (e) {
    return errorResponse(e);
  }
}
export async function POST(req: Request) {
  try {
    guardOrigin(req);
    const { db, user, profile } = await identity();
    const input = z
      .object({
        project_id: z.uuid(),
        freelancer_id: z.uuid(),
        message: z.string().min(10).max(2000),
      })
      .parse(await body(req));
    if (profile?.role !== 'client') throw new HttpError(403, 'Only clients can send invitations.');
    checkError((await db.from('invitations').insert({ ...input, client_id: user.id })).error);
    return NextResponse.json({ ok: true });
  } catch (e) {
    return errorResponse(e);
  }
}
export async function PATCH(req: Request) {
  try {
    guardOrigin(req);
    const { db, user } = await identity();
    const input = z
      .object({ id: z.uuid(), status: z.enum(['accepted', 'declined']) })
      .parse(await body(req));
    const { data, error } = await db
      .from('invitations')
      .update({ status: input.status })
      .eq('id', input.id)
      .eq('freelancer_id', user.id)
      .eq('status', 'pending')
      .select('id')
      .maybeSingle();
    checkError(error);
    if (!data) throw new HttpError(404, 'Pending invitation not found.');
    return NextResponse.json({ ok: true });
  } catch (e) {
    return errorResponse(e);
  }
}
