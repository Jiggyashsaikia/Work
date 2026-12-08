import { NextResponse } from 'next/server';
import { projectSchema } from '@/schemas';
import { embedding } from '@/lib/ai/embeddings';
import { aiAllowed } from '@/lib/security/quota';
import { body, checkError, errorResponse, guardOrigin, identity } from '@/lib/security/api';
export async function GET() {
  try {
    const { db } = await identity();
    const { data, error } = await db
      .from('projects')
      .select('document')
      .order('updated_at', { ascending: false });
    checkError(error);
    return NextResponse.json(data?.map((r) => r.document) || []);
  } catch (e) {
    return errorResponse(e);
  }
}
export async function POST(req: Request) {
  try {
    guardOrigin(req);
    const { db, user } = await identity();
    const project = projectSchema.parse(await body(req));
    const vector = (await aiAllowed(req))
      ? await embedding(
          project.description +
            ' ' +
            project.requirements.map((r) => r.text + ' ' + r.answer).join(' '),
        )
      : null;
    const { error } = await db.from('projects').upsert(
      {
        id: project.id,
        owner_id: user.id,
        document: project,
        updated_at: new Date().toISOString(),
        embedding: vector,
      },
      { onConflict: 'id' },
    );
    checkError(error);
    return NextResponse.json(project);
  } catch (e) {
    return errorResponse(e);
  }
}
