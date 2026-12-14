import { NextResponse } from 'next/server';
// Portfolio/skill/category/budget/availability matching runs in lib/matching.
export async function GET() {
  return NextResponse.json({ semantic: {}, source: 'portfolio' });
}
