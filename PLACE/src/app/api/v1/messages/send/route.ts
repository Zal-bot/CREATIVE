// src/app/api/messages/send/route.ts
import { NextResponse } from 'next/server';
import { supabase } from '@/utils/supabase-client'; // Use client for RLS-based queries
import { getUser, type AuthenticatedUser } from '@/utils/get-user';

export async function POST(request: Request) {
  try {
    const user: AuthenticatedUser | null = await getUser();
    if (!user || !user.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    const senderId = user.id;

    const { jobId, receiverId, text } = await request.json();

    if (!jobId) {
      return NextResponse.json({ error: 'Missing jobId in request body' }, { status: 400 });
    }
    if (!receiverId) {
      return NextResponse.json({ error: 'Missing receiverId in request body' }, { status: 400 });
    }
    if (!text || typeof text !== 'string' || text.trim() === '') {
      return NextResponse.json({ error: 'Missing or invalid text in request body' }, { status: 400 });
    }

    // RLS policies on the 'messages' table will enforce that the sender
    // is allowed to send a message to the receiver for this specific job.

    const { data: newMessage, error } = await supabase
      .from('messages')
      .insert({
        job_id: jobId,
        sender_id: senderId,
        receiver_id: receiverId,
        content: text,
      })
      .select()
      .single(); // Assuming you want to return the created message

    if (error) {
      /* TODO: S28 — replace with structured logger */
      // Check for specific error codes or messages if needed, e.g., RLS violation
      if (error.code === '42501' || error.message.includes('row level security')) { // RLS violation
        return NextResponse.json({ error: 'Forbidden: You are not allowed to send this message or the job/receiver is invalid.' }, { status: 403 });
      }
      return NextResponse.json({ error: 'Failed to send message', details: error.message }, { status: 500 });
    }

    // Optionally, trigger a real-time event here for the receiver
    // e.g., using Supabase Realtime: supabase.channel(`messages_${jobId}_${receiverId}`).send(...)

    return NextResponse.json(newMessage, { status: 201 });

  } catch (err) {
    let errorMessage = 'Internal Server Error';
    if (err instanceof SyntaxError) { // Specifically for request.json() errors
        return NextResponse.json({ error: 'Invalid JSON in request body' }, { status: 400 });
    }
    if (err instanceof Error) {
      errorMessage = err.message;
    }
    /* TODO: S28 — replace with structured logger */
    return NextResponse.json({ error: 'Internal Server Error', details: errorMessage }, { status: 500 });
  }
}
