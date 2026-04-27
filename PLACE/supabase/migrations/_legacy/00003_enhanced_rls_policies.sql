-- Drop existing policies to redefine them with more granular control
-- Note: Policies for 'profiles' are not needed as the table is removed.
DROP POLICY IF EXISTS "Products are viewable by everyone" ON products;
DROP POLICY IF EXISTS "Creators can manage their products" ON products;
DROP POLICY IF EXISTS "Users can view their own connections" ON connections;
DROP POLICY IF EXISTS "Connectors can initiate connections" ON connections;
DROP POLICY IF EXISTS "Users can update their own connections" ON connections;
DROP POLICY IF EXISTS "Reviews are viewable by everyone" ON reviews;
DROP POLICY IF EXISTS "Users can create reviews for completed connections" ON reviews;

-- Enhanced Products Policies
CREATE POLICY "Active products are viewable by authenticated users"
  ON products FOR SELECT
  USING (
    auth.role() = 'authenticated'
    AND status = 'active'
  );

CREATE POLICY "Creators can manage their own products"
  ON products FOR ALL
  USING (
    auth.uid() = creator_id -- Assuming creator_id on products table is a UUID that matches auth.uid() and refers to a user in 'users' table
    AND EXISTS (
      SELECT 1 FROM users -- MODIFIED
      WHERE id = auth.uid()
      AND role = 'creator'
    )
  )
  WITH CHECK (
    auth.uid() = creator_id
    AND EXISTS (
      SELECT 1 FROM users -- MODIFIED
      WHERE id = auth.uid()
      AND role = 'creator'
    )
  );

-- Enhanced Connections Policies
CREATE POLICY "Users can view their connections"
  ON connections FOR SELECT
  USING (
    auth.role() = 'authenticated'
    AND (
      auth.uid() = connector_id -- Assuming connector_id on connections table is a UUID that matches auth.uid()
      OR auth.uid() = creator_id -- Assuming creator_id on connections table is a UUID that matches auth.uid()
    )
  );

CREATE POLICY "Connectors can create connections"
  ON connections FOR INSERT
  WITH CHECK (
    auth.uid() = connector_id
    AND EXISTS (
      SELECT 1 FROM users -- MODIFIED
      WHERE id = auth.uid()
      AND role = 'connector'
    )
    AND NOT EXISTS ( -- Prevent duplicate pending/accepted connections
      SELECT 1 FROM connections
      WHERE connector_id = auth.uid()
      AND creator_id = NEW.creator_id
      AND status IN ('pending', 'accepted')
    )
  );

CREATE POLICY "Users can update their connection status"
  ON connections FOR UPDATE
  USING (
    CASE
      WHEN NEW.status = 'accepted' THEN
        auth.uid() = creator_id -- Only creator can accept
        AND OLD.status = 'pending'
      WHEN NEW.status = 'rejected' THEN
        (auth.uid() = creator_id OR auth.uid() = connector_id) -- Either can reject
        AND OLD.status IN ('pending', 'accepted')
      WHEN NEW.status = 'completed' THEN
        (auth.uid() = creator_id OR auth.uid() = connector_id) -- Either can complete
        AND OLD.status = 'accepted'
      ELSE false
    END
  );

-- Enhanced Reviews Policies
CREATE POLICY "Reviews are viewable by authenticated users"
  ON reviews FOR SELECT
  USING (auth.role() = 'authenticated');

CREATE POLICY "Users can create reviews for completed connections"
  ON reviews FOR INSERT
  WITH CHECK (
    auth.role() = 'authenticated'
    AND (
      -- Connector reviewing creator for a specific job
      ( 
        NEW.review_type = 'connector_reviewing_creator' AND
        auth.uid() = NEW.reviewer_id AND -- Reviewer is the authenticated user
        NEW.reviewer_id IN (SELECT id FROM users WHERE role = 'connector') AND -- Reviewer must be a connector
        EXISTS ( -- Job exists, was assigned to this connector, and creator is the one being reviewed
          SELECT 1 FROM jobs j
          WHERE j.id = NEW.job_id
            AND j.assigned_to = NEW.reviewer_id -- Connector (reviewer) was assigned
            AND j.creator_id = NEW.reviewed_user_id -- Creator is being reviewed
            -- AND j.status = 'completed' -- Consider if review only allowed on completed jobs
        )
        AND NOT EXISTS ( -- Prevent duplicate reviews
            SELECT 1 FROM reviews r
            WHERE r.job_id = NEW.job_id
            AND r.reviewer_id = NEW.reviewer_id
            AND r.reviewed_user_id = NEW.reviewed_user_id
            AND r.review_type = 'connector_reviewing_creator'
        )
      )
      OR
      -- Creator reviewing connector for a specific job
      (
        NEW.review_type = 'creator_reviewing_connector' AND
        auth.uid() = NEW.reviewer_id AND -- Reviewer is the authenticated user
        NEW.reviewer_id IN (SELECT id FROM users WHERE role = 'creator') AND -- Reviewer must be a creator
        EXISTS ( -- Job exists, was created by this creator, and connector is the one being reviewed
          SELECT 1 FROM jobs j
          WHERE j.id = NEW.job_id
            AND j.creator_id = NEW.reviewer_id -- Creator (reviewer) created the job
            AND j.assigned_to = NEW.reviewed_user_id -- Connector is being reviewed
            -- AND j.status = 'completed' -- Consider if review only allowed on completed jobs
        )
         AND NOT EXISTS ( -- Prevent duplicate reviews
            SELECT 1 FROM reviews r
            WHERE r.job_id = NEW.job_id
            AND r.reviewer_id = NEW.reviewer_id
            AND r.reviewed_user_id = NEW.reviewed_user_id
            AND r.review_type = 'creator_reviewing_connector'
        )
      )
    )
  );

CREATE POLICY "Users cannot update reviews"
  ON reviews FOR UPDATE
  USING (false);

CREATE POLICY "Users cannot delete reviews"
  ON reviews FOR DELETE
  USING (false); 