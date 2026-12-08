import { NextResponse } from 'next/server';
import { z } from 'zod';
import { identity, checkError, errorResponse, HttpError } from '@/lib/security/api';
export async function GET(req: Request) {
  try {
    const { db, user } = await identity();
    const id = z.uuid().parse(new URL(req.url).searchParams.get('project'));
    const { data, error } = await db
      .from('projects')
      .select('embedding')
      .eq('id', id)
      .eq('owner_id', user.id)
      .single();
    checkError(error);
    if (!data) throw new HttpError(404, 'Project not found');
    if (!data.embedding) return NextResponse.json({ semantic: {}, source: 'portfolio' });
    const result = await db.rpc('match_freelancers', {
      query_embedding: data.embedding,
      match_count: 50,
    });
    checkError(result.error);
    return NextResponse.json({
      semantic: Object.fromEntries(
        (result.data || []).map((r: { id: string; similarity: number }) => [r.id, r.similarity]),
      ),
      source: 'semantic',
    });
  } catch (e) {
    return errorResponse(e);
  }
}
