import { connection, NextResponse } from 'next/server';
import { searchArchiveStories } from '@/lib/storage';

export async function GET(request: Request) {
  await connection();
  try {
    const { searchParams } = new URL(request.url);
    const q = searchParams.get('q')?.trim() ?? '';

    if (q.length < 2) {
      return NextResponse.json({ query: q, stories: [] });
    }

    const stories = await searchArchiveStories(q, 24);
    return NextResponse.json({ query: q, stories });
  } catch (error) {
    console.error('Archive search failed:', error);
    return NextResponse.json(
      { error: 'Unable to search the edition archive right now.' },
      { status: 500 }
    );
  }
}
