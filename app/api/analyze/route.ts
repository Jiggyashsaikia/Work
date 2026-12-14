import { NextResponse } from 'next/server';
import { analyzeSchema } from '@/schemas';
import { analyzeRequest } from '@/lib/ai/analyze';
import { body, errorResponse, guardOrigin } from '@/lib/security/api';
import { aiAllowed } from '@/lib/security/quota';
export async function POST(req: Request) {
  try {
    guardOrigin(req);
    const { text } = analyzeSchema.parse(await body(req));
    const result = await analyzeRequest(text, await aiAllowed(req));
    return NextResponse.json(result, {
      headers: {
        'Cache-Control': 'no-store',
        ...('retryAfter' in result && result.retryAfter
          ? { 'Retry-After': String(result.retryAfter) }
          : {}),
      },
    });
  } catch (e) {
    return errorResponse(e);
  }
}
