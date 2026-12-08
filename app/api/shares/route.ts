import { NextResponse } from 'next/server';
import { z } from 'zod';
import { randomBytes } from 'node:crypto';
import {
  body,
  checkError,
  errorResponse,
  guardOrigin,
  identity,
  HttpError,
} from '@/lib/security/api';
export async function POST(req: Request) {
  try {
    guardOrigin(req);
    const { db, user } = await identity();
    const { project_id } = z.object({ project_id: z.uuid() }).parse(await body(req));
    const token = randomBytes(24).toString('hex');
    const { data, error } = await db
      .from('projects')
      .update({ share_token: token })
      .eq('id', project_id)
      .eq('owner_id', user.id)
      .select('id')
      .maybeSingle();
    checkError(error);
    if (!data) throw new HttpError(404, 'Project not found.');
    return NextResponse.json({
      url: `${process.env.APP_URL || new URL(req.url).origin}/share/${token}`,
    });
  } catch (e) {
    return errorResponse(e);
  }
}
export async function DELETE(req: Request) {
  try {
    guardOrigin(req);
    const { db, user } = await identity();
    const { project_id } = z.object({ project_id: z.uuid() }).parse(await body(req));
    const { data, error } = await db
      .from('projects')
      .update({ share_token: null })
      .eq('id', project_id)
      .eq('owner_id', user.id)
      .select('id')
      .maybeSingle();
    checkError(error);
    if (!data) throw new HttpError(404, 'Project not found.');
    return NextResponse.json({ ok: true });
  } catch (e) {
    return errorResponse(e);
  }
}
