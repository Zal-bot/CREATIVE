-- Create notifications table
CREATE TABLE notifications (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  user_id UUID REFERENCES users(id) NOT NULL,
  type TEXT NOT NULL,
  title TEXT NOT NULL,
  message TEXT,
  data JSONB DEFAULT '{}'::jsonb,
  read BOOLEAN DEFAULT false,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc'::text, NOW()) NOT NULL,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc'::text, NOW()) NOT NULL
);

-- Create index for faster queries
CREATE INDEX idx_notifications_user_id ON notifications(user_id);
CREATE INDEX idx_notifications_created_at ON notifications(created_at DESC);
CREATE INDEX idx_notifications_read ON notifications(read);

-- Enable RLS
ALTER TABLE notifications ENABLE ROW LEVEL SECURITY;

-- Create RLS policies
CREATE POLICY "Users can view their own notifications"
  ON notifications FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "System can create notifications via SECURITY DEFINER functions"
  ON notifications FOR INSERT
  WITH CHECK (true); -- Broad check, actual insertion controlled by functions

CREATE POLICY "Users can update their own notifications (read status only)"
  ON notifications FOR UPDATE
  USING (auth.uid() = user_id)
  WITH CHECK (
    OLD.user_id = NEW.user_id AND
    OLD.type = NEW.type AND
    OLD.title = NEW.title AND
    OLD.message = NEW.message AND
    OLD.data IS NOT DISTINCT FROM NEW.data AND -- Handle JSONB nulls
    OLD.created_at = NEW.created_at
    -- Only NEW.read and NEW.updated_at can change
  );

-- Create function to create notifications
CREATE OR REPLACE FUNCTION create_notification(
  p_user_id UUID,
  p_type TEXT,
  p_title TEXT,
  p_message TEXT DEFAULT NULL,
  p_data JSONB DEFAULT '{}'::jsonb
) RETURNS notifications AS $$
DECLARE
  v_notification notifications;
BEGIN
  INSERT INTO notifications (user_id, type, title, message, data)
  VALUES (p_user_id, p_type, p_title, p_message, p_data)
  RETURNING * INTO v_notification;
  RETURN v_notification;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Create function to mark notifications as read
CREATE OR REPLACE FUNCTION mark_notifications_as_read(
  p_user_id UUID,
  p_notification_ids UUID[] DEFAULT NULL
) RETURNS SETOF notifications AS $$
BEGIN
  RETURN QUERY
  UPDATE notifications
  SET 
    read = true,
    updated_at = CURRENT_TIMESTAMP
  WHERE 
    user_id = p_user_id
    AND (p_notification_ids IS NULL OR id = ANY(p_notification_ids))
    AND read = false
  RETURNING *;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Trigger for new review notifications (Job-based reviews)
CREATE OR REPLACE FUNCTION notify_new_review()
RETURNS TRIGGER AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    PERFORM create_notification(
      NEW.reviewed_user_id, 
      'new_review',
      'You have received a new review',
      'Someone has left a review for your work on a job.',
      jsonb_build_object(
        'review_id', NEW.id,
        'job_id', NEW.job_id,
        'rating', NEW.rating,
        'reviewer_id', NEW.reviewer_id,
        'review_type', NEW.review_type
      )
    );
  END IF;
  RETURN NULL; -- AFTER triggers should usually return NULL
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE TRIGGER new_review_notification_trigger
  AFTER INSERT ON reviews
  FOR EACH ROW
  EXECUTE FUNCTION notify_new_review();

-- Optional: Connection-related notifications (if connections table is still actively used)
-- Verify 'connections' table structure and relevance before uncommenting/adapting
/*
CREATE OR REPLACE FUNCTION notify_connection_update()
RETURNS TRIGGER AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    PERFORM create_notification(
      NEW.creator_id, -- Assuming creator_id REFERENCES users(id)
      'connection_request',
      'New Connection Request',
      'A user wants to connect with you regarding one of your services/offerings.',
      jsonb_build_object('connection_id', NEW.id, 'connector_id', NEW.connector_id)
    );
  ELSIF TG_OP = 'UPDATE' AND OLD.status != NEW.status THEN
    IF NEW.status = 'accepted' THEN
      PERFORM create_notification(
        NEW.connector_id, -- Assuming connector_id REFERENCES users(id)
        'connection_accepted',
        'Connection Accepted',
        'Your connection request has been accepted.',
        jsonb_build_object('connection_id', NEW.id, 'creator_id', NEW.creator_id)
      );
    ELSIF NEW.status = 'rejected' THEN
      PERFORM create_notification(
        NEW.connector_id,
        'connection_rejected',
        'Connection Rejected',
        'Your connection request was not accepted.',
        jsonb_build_object('connection_id', NEW.id, 'creator_id', NEW.creator_id)
      );
    ELSIF NEW.status = 'completed' THEN
      PERFORM create_notification(
        NEW.creator_id,
        'connection_completed',
        'Connection Completed',
        'A connection has been marked as completed.',
        jsonb_build_object('connection_id', NEW.id, 'connector_id', NEW.connector_id)
      );
      PERFORM create_notification(
        NEW.connector_id,
        'connection_completed',
        'Connection Completed',
        'A connection has been marked as completed.',
        jsonb_build_object('connection_id', NEW.id, 'creator_id', NEW.creator_id)
      );
    END IF;
  END IF;
  RETURN NULL; -- AFTER triggers should usually return NULL
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE TRIGGER connection_notification_trigger
  AFTER INSERT OR UPDATE ON connections
  FOR EACH ROW
  EXECUTE FUNCTION notify_connection_update();
*/ 