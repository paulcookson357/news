import { revalidatePath } from 'next/cache';
import { connection, NextResponse } from 'next/server';
import { extractStoryInterest } from '@/lib/interests';
import {
  deleteInterestTopic,
  loadInterestProfile,
  recordStoryLike,
  removeStoryLike,
} from '@/lib/storage';

interface ToggleInterestBody {
  action?: 'toggle' | 'delete_topic';
  liked?: boolean;
  slug?: string;
  story?: {
    id?: string;
    title?: string;
    summary?: string;
    section?: string;
  };
}

export async function GET() {
  await connection();
  try {
    const profile = await loadInterestProfile(true);
    return NextResponse.json(profile);
  } catch (error) {
    console.error('Failed to load reader interests:', error);
    return NextResponse.json(
      { error: 'Unable to load reader interests right now.' },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as ToggleInterestBody;

    if (body.action === 'delete_topic') {
      const slug = body.slug?.trim();
      if (!slug) {
        return NextResponse.json(
          { error: 'Missing topic slug.' },
          { status: 400 }
        );
      }
      const profile = await deleteInterestTopic(slug);
      revalidatePath('/');
      return NextResponse.json({ ok: true, profile });
    }

    const storyId = body.story?.id?.trim();
    const title = body.story?.title?.trim();
    if (!storyId || !title) {
      return NextResponse.json(
        { error: 'Story id and title are required.' },
        { status: 400 }
      );
    }

    if (body.liked === false) {
      const profile = await removeStoryLike(storyId);
      revalidatePath('/');
      return NextResponse.json({ ok: true, liked: false, profile });
    }

    const existingProfile = await loadInterestProfile();
    const extracted = await extractStoryInterest(
      {
        title,
        summary: body.story?.summary ?? '',
        section: body.story?.section ?? 'world',
      },
      existingProfile.topics.map((t) => ({
        slug: t.slug,
        label: t.label,
        keywords: t.keywords,
      }))
    );

    const profile = await recordStoryLike({
      storyId,
      title,
      summary: body.story?.summary ?? '',
      section: body.story?.section ?? 'world',
      topicSlug: extracted.topicSlug,
      topicLabel: extracted.topicLabel,
      searchQuery: extracted.searchQuery,
      keywords: extracted.keywords,
    });

    revalidatePath('/');
    return NextResponse.json({
      ok: true,
      liked: true,
      matchedTopic: {
        slug: extracted.topicSlug,
        label: extracted.topicLabel,
      },
      profile,
    });
  } catch (error) {
    console.error('Failed to update reader interest:', error);
    return NextResponse.json(
      { error: 'Unable to save topic preference right now.' },
      { status: 500 }
    );
  }
}
