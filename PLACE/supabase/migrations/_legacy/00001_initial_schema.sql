-- Create custom types
CREATE TYPE user_role AS ENUM ('creator', 'connector', 'admin');
CREATE TYPE connection_status AS ENUM ('pending', 'accepted', 'rejected', 'completed');

-- Enable necessary extensions
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- Remove profiles table creation
-- Create products/services table (for creators)
CREATE TABLE products (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  creator_id UUID REFERENCES users(id) NOT NULL,
  title TEXT NOT NULL,
  description TEXT,
  price DECIMAL(10,2) NOT NULL,
  availability INTEGER NOT NULL DEFAULT 0,
  images TEXT[] DEFAULT ARRAY[]::TEXT[],
  category TEXT,
  status TEXT DEFAULT 'active',
  tags TEXT[] DEFAULT ARRAY[]::TEXT[],
  created_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc'::text, NOW()) NOT NULL,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc'::text, NOW()) NOT NULL
);

-- Create connections table (between creators and connectors)
CREATE TABLE connections (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  connector_id UUID REFERENCES users(id) NOT NULL,
  creator_id UUID REFERENCES users(id) NOT NULL,
  status connection_status DEFAULT 'pending',
  message TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc'::text, NOW()) NOT NULL,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc'::text, NOW()) NOT NULL,
  CONSTRAINT different_users CHECK (connector_id != creator_id)
);

-- Create reviews table (bi-directional between creators and connectors)
CREATE TABLE reviews (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  creator_id UUID REFERENCES users(id) NOT NULL,
  connector_id UUID REFERENCES users(id) NOT NULL,
  rating INTEGER CHECK (rating >= 1 AND rating <= 5) NOT NULL,
  comment TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc'::text, NOW()) NOT NULL,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc'::text, NOW()) NOT NULL,
  CONSTRAINT different_reviewers CHECK (creator_id != connector_id)
);

-- Set up Row Level Security (RLS)
ALTER TABLE products ENABLE ROW LEVEL SECURITY;
ALTER TABLE connections ENABLE ROW LEVEL SECURITY;
ALTER TABLE reviews ENABLE ROW LEVEL SECURITY;

-- Remove profiles policies
-- Products policies
CREATE POLICY "Products are viewable by everyone"
  ON products FOR SELECT
  USING (status = 'active');

CREATE POLICY "Creators can manage their products"
  ON products FOR ALL
  USING (
    auth.uid() = creator_id
    AND EXISTS (
      SELECT 1 FROM users
      WHERE id = auth.uid()
      AND role = 'creator'
    )
  );

-- Connections policies
CREATE POLICY "Users can view their own connections"
  ON connections FOR SELECT
  USING (
    auth.uid() = connector_id 
    OR auth.uid() = creator_id
  );

CREATE POLICY "Connectors can initiate connections"
  ON connections FOR INSERT
  WITH CHECK (
    auth.uid() = connector_id
    AND EXISTS (
      SELECT 1 FROM users
      WHERE id = auth.uid()
      AND role = 'connector'
    )
  );

CREATE POLICY "Users can update their own connections"
  ON connections FOR UPDATE
  USING (
    (auth.uid() = connector_id OR auth.uid() = creator_id)
    AND status != 'completed'
  );

-- Reviews policies
CREATE POLICY "Reviews are viewable by everyone"
  ON reviews FOR SELECT
  USING (true);

CREATE POLICY "Users can create reviews for completed connections"
  ON reviews FOR INSERT
  WITH CHECK (
    (
      -- Connector reviewing creator
      (auth.uid() = connector_id AND EXISTS (
        SELECT 1 FROM connections
        WHERE connector_id = auth.uid()
        AND creator_id = reviews.creator_id
        AND status = 'completed'
      ))
      OR
      -- Creator reviewing connector
      (auth.uid() = creator_id AND EXISTS (
        SELECT 1 FROM connections
        WHERE creator_id = auth.uid()
        AND connector_id = reviews.connector_id
        AND status = 'completed'
      ))
    )
  );

-- Remove profiles triggers and functions
-- ... existing code ... 