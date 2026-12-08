import { NextResponse } from 'next/server';
import { analyzeSchema } from '@/schemas';
import { analyzeRequest } from '@/lib/ai/analyze';
import { body, errorResponse, guardOrigin } from '@/lib/security/api';
import { aiAllowed } from '@/lib/security/quota';
export async function POST(req: Request) {
  try {
    guardOrigin(req);
    const { text } = analyzeSchema.parse(await body(req));
    return NextResponse.json(await analyzeRequest(text, await aiAllowed(req)));
  } catch (e) {
    return errorResponse(e);
  }
}
