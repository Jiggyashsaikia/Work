import { NextResponse } from 'next/server';
import { ZodError } from 'zod';
import { supabaseServer } from '@/lib/supabase/server';
import { cloudConfigured } from '@/lib/security/config';
export class HttpError extends Error {
  constructor(
    public status: number,
    message: string,
  ) {
    super(message);
  }
}
export function guardOrigin(req: Request) {
  const origin = req.headers.get('origin');
  if (origin && origin !== new URL(req.url).origin && origin !== process.env.APP_URL)
    throw new HttpError(403, 'Request origin is not allowed.');
}
export async function body(req: Request) {
  if (Number(req.headers.get('content-length') ?? 0) > 100000)
    throw new HttpError(413, 'Request too large.');
  const text = await req.text();
  if (text.length > 100000) throw new HttpError(413, 'Request too large.');
  try {
    return JSON.parse(text);
  } catch {
    throw new HttpError(400, 'Invalid JSON.');
  }
}
export async function identity() {
  if (!cloudConfigured())
    throw new HttpError(503, 'Cloud services are not configured. Use the local demo.');
  const db = await supabaseServer();
  const {
    data: { user },
  } = await db.auth.getUser();
  if (!user) throw new HttpError(401, 'Sign in to use cloud storage.');
  const { data: profile } = await db
    .from('profiles')
    .select('role,name')
    .eq('id', user.id)
    .single();
  return { db, user, profile };
}
export function errorResponse(error: unknown) {
  if (error instanceof ZodError)
    return NextResponse.json(
      { error: error.issues.map((i) => i.message).join('; ') },
      { status: 400 },
    );
  if (error instanceof HttpError)
    return NextResponse.json({ error: error.message }, { status: error.status });
  console.error(error instanceof Error ? error.message : 'Request failed');
  return NextResponse.json(
    { error: 'The request could not be completed. Check service configuration and try again.' },
    { status: 500 },
  );
}
export function checkError(error: { message: string } | null) {
  if (error) throw new HttpError(400, error.message);
}
