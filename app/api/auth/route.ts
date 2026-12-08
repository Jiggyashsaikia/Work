import { NextResponse } from 'next/server';
import { z } from 'zod';
import { createClient } from '@supabase/supabase-js';
import { supabaseServer } from '@/lib/supabase/server';
import { cloudConfigured } from '@/lib/security/config';
import {
  body,
  checkError,
  errorResponse,
  guardOrigin,
  identity,
  HttpError,
} from '@/lib/security/api';
const schema = z.object({
  action: z.enum(['login', 'register', 'reset', 'logout', 'password', 'delete']),
  email: z.email().optional(),
  password: z.string().min(10).max(128).optional(),
  name: z.string().min(2).max(80).optional(),
  role: z.enum(['client', 'freelancer']).optional(),
});
export async function POST(req: Request) {
  try {
    guardOrigin(req);
    if (!cloudConfigured()) throw new HttpError(503, 'Cloud authentication is not configured.');
    const input = schema.parse(await body(req));
    const db = await supabaseServer();
    const origin = process.env.APP_URL || new URL(req.url).origin;
    if (input.action === 'logout') {
      checkError((await db.auth.signOut()).error);
      return NextResponse.json({ message: 'Signed out.' });
    }
    if (input.action === 'delete') {
      const { user } = await identity();
      if (!input.password) throw new HttpError(400, 'Confirm your password.');
      checkError(
        (await db.auth.signInWithPassword({ email: user.email!, password: input.password })).error,
      );
      if (!process.env.SUPABASE_SERVICE_ROLE_KEY)
        throw new HttpError(503, 'Account deletion is not configured. Contact the administrator.');
      const admin = createClient(
        process.env.NEXT_PUBLIC_SUPABASE_URL!,
        process.env.SUPABASE_SERVICE_ROLE_KEY,
        { auth: { persistSession: false } },
      );
      checkError((await admin.auth.admin.deleteUser(user.id)).error);
      await db.auth.signOut();
      return NextResponse.json({ message: 'Account and owned records deleted.' });
    }
    if (input.action === 'password') {
      if (!input.password) throw new HttpError(400, 'A new password is required.');
      await identity();
      checkError((await db.auth.updateUser({ password: input.password })).error);
      return NextResponse.json({ message: 'Password updated.' });
    }
    if (!input.email) throw new HttpError(400, 'Email is required.');
    if (input.action === 'reset') {
      checkError(
        (
          await db.auth.resetPasswordForEmail(input.email, {
            redirectTo: `${origin}/auth/callback?next=/auth?mode=password`,
          })
        ).error,
      );
      return NextResponse.json({ message: 'If this account exists, a reset link has been sent.' });
    }
    if (!input.password) throw new HttpError(400, 'Password is required.');
    if (input.action === 'register') {
      checkError(
        (
          await db.auth.signUp({
            email: input.email,
            password: input.password,
            options: {
              emailRedirectTo: `${origin}/auth/callback?next=/onboarding`,
              data: { name: input.name || 'New member', role: input.role || 'client' },
            },
          })
        ).error,
      );
      return NextResponse.json({
        message: 'Check your email to verify your account, then sign in.',
      });
    }
    checkError(
      (await db.auth.signInWithPassword({ email: input.email, password: input.password })).error,
    );
    return NextResponse.json({ message: 'Welcome back.' });
  } catch (e) {
    return errorResponse(e);
  }
}
