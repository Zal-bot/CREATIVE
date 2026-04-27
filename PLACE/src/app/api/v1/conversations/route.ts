// src/app/api/conversations/route.ts
import { NextResponse } from 'next/server';
import { supabase } from '@/utils/supabase-client'; // Use client for RLS-based queries
import { getUser, type AuthenticatedUser } from '@/utils/get-user';

// Type definitions for Supabase query results
interface UserProfile {
  id: string;
  full_name: string | null;
  avatar_url: string | null;
}

interface ApplicationWithUser {
  user_id: string;
  users: UserProfile | null; // User profile of the applicant
}

interface JobWithApplications {
  id: string; // Job ID
  title: string | null;
  applications: ApplicationWithUser[];
}

interface JobWithCreator {
  id: string; // Job ID
  title: string | null;
  creator_id: string;
  users: UserProfile | null; // User profile of the creator (using the foreign key alias)
}

interface ApplicationWithJobCreator {
  jobs: JobWithCreator | null;
}

// Assuming getUser() returns an object like: { id: string, role: 'creator' | 'connector', ...otherUserDetails }
// Assuming users table has: id, full_name, avatar_url, role
// Assuming jobs table has: id, creator_id, title
// Assuming applications table has: id, job_id, user_id (applicant_id)
// Assuming messages table has: id, job_id, sender_id, receiver_id, content, created_at

export async function GET(request: Request) {
  try {
    const user: AuthenticatedUser | null = await getUser();
    if (!user || !user.id || !user.role) {
      return NextResponse.json({ error: 'Unauthorized or missing user data' }, { status: 401 });
    }

    let chatPartnersQuery;
    const currentUserId = user.id;

    if (user.role === 'creator') {
      // Creator: Find applicants for their jobs
      // We need job_id, job_title, applicant_id, applicant_name, applicant_avatar_url
      chatPartnersQuery = supabase
        .from('jobs')
        .select(`
          id, 
          title, 
          applications!inner ( user_id, users!inner (id, full_name, avatar_url) )
        `)
        .eq('creator_id', currentUserId)
        .not('applications.user_id', 'is', null); // Ensure there are applications

    } else if (user.role === 'connector') {
      // Connector: Find creators of jobs they applied to
      // We need job_id, job_title, creator_id, creator_name, creator_avatar_url
      chatPartnersQuery = supabase
        .from('applications')
        .select(`
          jobs!inner (id, title, creator_id, users!jobs_creator_id_fkey (id, full_name, avatar_url))
        `)
        .eq('user_id', currentUserId);

    } else {
      return NextResponse.json({ error: 'Invalid user role' }, { status: 400 });
    }

    const { data: chatPartnerData, error: chatPartnerError } = await chatPartnersQuery as 
      { data: JobWithApplications[] | ApplicationWithJobCreator[] | null; error: any };

    if (chatPartnerError) {
      /* TODO: S28 — replace with structured logger */
      return NextResponse.json({ error: 'Failed to fetch chat partners', details: chatPartnerError.message }, { status: 500 });
    }

    if (!chatPartnerData) {
      return NextResponse.json([]); // No chats found
    }

    const conversations = [];

    for (const rawItem of chatPartnerData) {
      let jobId, jobTitle, otherUserId, otherUserName, otherUserAvatarUrl;

      if (user.role === 'creator') {
        const item = rawItem as JobWithApplications;
        // item is a job with applications
        jobId = item.id;
        jobTitle = item.title;
        // A job can have multiple applications, so iterate through them
        for (const app of item.applications) {
          if (app.users) { // app.users is the applicant
            otherUserId = app.users.id;
            otherUserName = app.users.full_name;
            otherUserAvatarUrl = app.users.avatar_url;

            const { data: lastMessageData, error: lastMessageError } = await supabase
              .from('messages')
              .select('content, created_at, sender_id, receiver_id')
              .eq('job_id', jobId)
              .or(`and(sender_id.eq.${currentUserId},receiver_id.eq.${otherUserId}),and(sender_id.eq.${otherUserId},receiver_id.eq.${currentUserId})`)
              .order('created_at', { ascending: false })
              .limit(1)
              .single();

            conversations.push({
              id: `${jobId}:${otherUserId}`,
              jobId,
              jobTitle,
              otherUserId,
              otherUserName,
              otherUserAvatarUrl,
              lastMessage: lastMessageData?.content || 'No messages yet.',
              timestamp: lastMessageData?.created_at || new Date(0).toISOString(), // Use a very old date if no messages
              unreadCount: 0, // Placeholder
            });
          }
        }
      } else { // Connector
        const item = rawItem as ApplicationWithJobCreator;
        // item is an application with job and creator details
        if (item.jobs && item.jobs.users) { // item.jobs.users is the creator
          jobId = item.jobs.id;
          jobTitle = item.jobs.title;
          otherUserId = item.jobs.users.id;
          otherUserName = item.jobs.users.full_name;
          otherUserAvatarUrl = item.jobs.users.avatar_url;

          const { data: lastMessageData, error: lastMessageError } = await supabase
            .from('messages')
            .select('content, created_at, sender_id, receiver_id')
            .eq('job_id', jobId)
            .or(`and(sender_id.eq.${currentUserId},receiver_id.eq.${otherUserId}),and(sender_id.eq.${otherUserId},receiver_id.eq.${currentUserId})`)
            .order('created_at', { ascending: false })
            .limit(1)
            .single();
          
          conversations.push({
            id: `${jobId}:${otherUserId}`,
            jobId,
            jobTitle,
            otherUserId,
            otherUserName,
            otherUserAvatarUrl,
            lastMessage: lastMessageData?.content || 'No messages yet.',
            timestamp: lastMessageData?.created_at || new Date(0).toISOString(),
            unreadCount: 0, // Placeholder
          });
        }
      }
    }

    // Sort conversations by the timestamp of the last message, most recent first
    conversations.sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());

    return NextResponse.json(conversations);

  } catch (error) {
    let errorMessage = 'Internal Server Error';
    if (error instanceof Error) {
      errorMessage = error.message;
    }
    /* TODO: S28 — replace with structured logger */
    return NextResponse.json({ error: 'Internal Server Error', details: errorMessage }, { status: 500 });
  }
}
