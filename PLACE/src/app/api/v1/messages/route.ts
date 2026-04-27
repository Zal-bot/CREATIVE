// src/app/api/messages/route.ts
import { NextResponse } from 'next/server';
import { supabase } from '@/utils/supabase-client'; // Use client for RLS-based queries
import { getUser, type AuthenticatedUser } from '@/utils/get-user';

export async function GET(request: Request) {
  try {
    const user: AuthenticatedUser | null = await getUser();
    if (!user || !user.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    const currentUserId = user.id;

    const { searchParams } = new URL(request.url);
    const jobId = searchParams.get('jobId');
    const otherUserId = searchParams.get('otherUserId');

    if (!jobId) {
      return NextResponse.json({ error: 'Missing jobId parameter' }, { status: 400 });
    }
    if (!otherUserId) {
      return NextResponse.json({ error: 'Missing otherUserId parameter' }, { status: 400 });
    }

    const { data: messages, error } = await supabase
      .from('messages')
      .select('*') // Select all relevant message fields
      .eq('job_id', jobId)
      .or(`and(sender_id.eq.${currentUserId},receiver_id.eq.${otherUserId}),and(sender_id.eq.${otherUserId},receiver_id.eq.${currentUserId})`)
      .order('created_at', { ascending: true });

    if (error) {
      /* TODO: S28 — replace with structured logger */
      return NextResponse.json({ error: 'Failed to fetch messages', details: error.message }, { status: 500 });
    }

    return NextResponse.json(messages || []);

  } catch (err) {
    let errorMessage = 'Internal Server Error';
    if (err instanceof Error) {
      errorMessage = err.message;
    }
    /* TODO: S28 — replace with structured logger */
    return NextResponse.json({ error: 'Internal Server Error', details: errorMessage }, { status: 500 });
  }
}
