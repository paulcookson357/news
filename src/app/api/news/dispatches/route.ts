import { connection, NextResponse } from 'next/server';
import { loadEdition, loadLatestDispatches } from '@/lib/storage';

export async function GET() {
  await connection();
  try {
    const [stories, edition] = await Promise.all([
      loadLatestDispatches(200),
      loadEdition(),
    ]);
    return NextResponse.json({
      stories,
      updatedAt: edition?.updatedAt ?? new Date().toISOString(),
      sections: edition?.sections ?? [],
    });
  } catch (error) {
    console.error('Failed to load latest dispatches:', error);
    return NextResponse.json(
      { error: 'Unable to retrieve the latest dispatches right now.' },
      { status: 500 }
    );
  }
}
