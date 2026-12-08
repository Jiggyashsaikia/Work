import { NextResponse } from 'next/server';
import { freelancerSchema } from '@/schemas';
import { embedding } from '@/lib/ai/embeddings';
import { aiAllowed } from '@/lib/security/quota';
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
export async function GET() {
  try {
    if (!cloudConfigured()) return NextResponse.json([]);
    const db = await supabaseServer();
    const { data, error } = await db.from('freelancers').select('document');
    checkError(error);
    // Rows can also be written through Supabase's REST API; validate on read.
    return NextResponse.json(
      (data || []).flatMap((r) => {
        const parsed = freelancerSchema.safeParse(r.document);
        return parsed.success ? [parsed.data] : [];
      }),
    );
  } catch (e) {
    return errorResponse(e);
  }
}
export async function POST(req: Request) {
  try {
    guardOrigin(req);
    const { db, user, profile } = await identity();
    if (profile?.role !== 'freelancer')
      throw new HttpError(403, 'A freelancer account is required.');
    const f = freelancerSchema.parse(await body(req));
    f.id = user.id;
    const vector = (await aiAllowed(req))
      ? await embedding(
          f.portfolio
            .map((p) => p.title + ' ' + p.description + ' ' + p.skills.join(' '))
            .join(' '),
        )
      : null;
    checkError(
      (
        await db.from('freelancers').upsert({
          id: user.id,
          document: f,
          published: f.published,
          embedding: vector,
        })
      ).error,
    );
    return NextResponse.json(f);
  } catch (e) {
    return errorResponse(e);
  }
}
