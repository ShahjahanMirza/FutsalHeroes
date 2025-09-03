-- Create shorts table for video metadata
CREATE TABLE IF NOT EXISTS shorts (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  title TEXT NOT NULL,
  video_url TEXT NOT NULL,
  thumbnail_url TEXT,
  duration INTEGER NOT NULL DEFAULT 0, -- in seconds
  file_size BIGINT DEFAULT 0, -- in bytes
  upload_type TEXT NOT NULL CHECK (upload_type IN ('player', 'team')),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  user_name TEXT NOT NULL,
  user_avatar TEXT,
  likes_count INTEGER DEFAULT 0,
  comments_count INTEGER DEFAULT 0,
  shares_count INTEGER DEFAULT 0,
  views_count INTEGER DEFAULT 0,
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create shorts_likes table for tracking user likes
CREATE TABLE IF NOT EXISTS shorts_likes (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  short_id UUID NOT NULL REFERENCES shorts(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  UNIQUE(short_id, user_id)
);

-- Create shorts_comments table for video comments
CREATE TABLE IF NOT EXISTS shorts_comments (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  short_id UUID NOT NULL REFERENCES shorts(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  user_name TEXT NOT NULL,
  user_avatar TEXT,
  comment TEXT NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create shorts_views table for tracking video views
CREATE TABLE IF NOT EXISTS shorts_views (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  short_id UUID NOT NULL REFERENCES shorts(id) ON DELETE CASCADE,
  user_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  ip_address INET,
  user_agent TEXT,
  view_date DATE DEFAULT CURRENT_DATE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  UNIQUE(short_id, user_id, view_date) -- One view per user per day
);

-- Create indexes for better performance
CREATE INDEX IF NOT EXISTS idx_shorts_user_id ON shorts(user_id);
CREATE INDEX IF NOT EXISTS idx_shorts_created_at ON shorts(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_shorts_likes_count ON shorts(likes_count DESC);
CREATE INDEX IF NOT EXISTS idx_shorts_views_count ON shorts(views_count DESC);
CREATE INDEX IF NOT EXISTS idx_shorts_likes_short_id ON shorts_likes(short_id);
CREATE INDEX IF NOT EXISTS idx_shorts_likes_user_id ON shorts_likes(user_id);
CREATE INDEX IF NOT EXISTS idx_shorts_comments_short_id ON shorts_comments(short_id);
CREATE INDEX IF NOT EXISTS idx_shorts_views_short_id ON shorts_views(short_id);

-- Enable Row Level Security (RLS)
ALTER TABLE shorts ENABLE ROW LEVEL SECURITY;
ALTER TABLE shorts_likes ENABLE ROW LEVEL SECURITY;
ALTER TABLE shorts_comments ENABLE ROW LEVEL SECURITY;
ALTER TABLE shorts_views ENABLE ROW LEVEL SECURITY;

-- RLS Policies for shorts table
CREATE POLICY "Anyone can view active shorts" ON shorts
  FOR SELECT USING (is_active = true);

CREATE POLICY "Users can insert their own shorts" ON shorts
  FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own shorts" ON shorts
  FOR UPDATE USING (auth.uid() = user_id);

CREATE POLICY "Users can delete their own shorts" ON shorts
  FOR DELETE USING (auth.uid() = user_id);

-- RLS Policies for shorts_likes table
CREATE POLICY "Anyone can view likes" ON shorts_likes
  FOR SELECT USING (true);

CREATE POLICY "Authenticated users can like shorts" ON shorts_likes
  FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can unlike their own likes" ON shorts_likes
  FOR DELETE USING (auth.uid() = user_id);

-- RLS Policies for shorts_comments table
CREATE POLICY "Anyone can view comments" ON shorts_comments
  FOR SELECT USING (true);

CREATE POLICY "Authenticated users can comment" ON shorts_comments
  FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own comments" ON shorts_comments
  FOR UPDATE USING (auth.uid() = user_id);

CREATE POLICY "Users can delete their own comments" ON shorts_comments
  FOR DELETE USING (auth.uid() = user_id);

-- RLS Policies for shorts_views table
CREATE POLICY "Anyone can view views" ON shorts_views
  FOR SELECT USING (true);

CREATE POLICY "Anyone can insert views" ON shorts_views
  FOR INSERT WITH CHECK (true);

-- Functions to update counters
CREATE OR REPLACE FUNCTION update_shorts_likes_count()
RETURNS TRIGGER AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    UPDATE shorts SET likes_count = likes_count + 1 WHERE id = NEW.short_id;
    RETURN NEW;
  ELSIF TG_OP = 'DELETE' THEN
    UPDATE shorts SET likes_count = likes_count - 1 WHERE id = OLD.short_id;
    RETURN OLD;
  END IF;
  RETURN NULL;
END;
$$ LANGUAGE plpgsql;

CREATE OR REPLACE FUNCTION update_shorts_comments_count()
RETURNS TRIGGER AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    UPDATE shorts SET comments_count = comments_count + 1 WHERE id = NEW.short_id;
    RETURN NEW;
  ELSIF TG_OP = 'DELETE' THEN
    UPDATE shorts SET comments_count = comments_count - 1 WHERE id = OLD.short_id;
    RETURN OLD;
  END IF;
  RETURN NULL;
END;
$$ LANGUAGE plpgsql;

CREATE OR REPLACE FUNCTION update_shorts_views_count()
RETURNS TRIGGER AS $$
BEGIN
  UPDATE shorts SET views_count = views_count + 1 WHERE id = NEW.short_id;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Triggers to automatically update counters
CREATE TRIGGER trigger_update_shorts_likes_count
  AFTER INSERT OR DELETE ON shorts_likes
  FOR EACH ROW EXECUTE FUNCTION update_shorts_likes_count();

CREATE TRIGGER trigger_update_shorts_comments_count
  AFTER INSERT OR DELETE ON shorts_comments
  FOR EACH ROW EXECUTE FUNCTION update_shorts_comments_count();

CREATE TRIGGER trigger_update_shorts_views_count
  AFTER INSERT ON shorts_views
  FOR EACH ROW EXECUTE FUNCTION update_shorts_views_count();

-- Function to update updated_at timestamp
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Triggers for updated_at
CREATE TRIGGER trigger_update_shorts_updated_at
  BEFORE UPDATE ON shorts
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER trigger_update_shorts_comments_updated_at
  BEFORE UPDATE ON shorts_comments
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- Create storage bucket for videos
INSERT INTO storage.buckets (id, name, public)
VALUES ('videos', 'videos', true)
ON CONFLICT (id) DO NOTHING;

-- Storage policies for videos bucket
CREATE POLICY "Anyone can view videos" ON storage.objects
  FOR SELECT USING (bucket_id = 'videos');

CREATE POLICY "Authenticated users can upload videos" ON storage.objects
  FOR INSERT WITH CHECK (
    bucket_id = 'videos' AND
    auth.role() = 'authenticated' AND
    (storage.foldername(name))[1] = 'shorts'
  );

CREATE POLICY "Users can update their own videos" ON storage.objects
  FOR UPDATE USING (
    bucket_id = 'videos' AND
    auth.uid()::text = (storage.foldername(name))[2]
  );

CREATE POLICY "Users can delete their own videos" ON storage.objects
  FOR DELETE USING (
    bucket_id = 'videos' AND
    auth.uid()::text = (storage.foldername(name))[2]
  );

-- Grant permissions to anon and authenticated roles
GRANT SELECT ON shorts TO anon;
GRANT ALL PRIVILEGES ON shorts TO authenticated;
GRANT SELECT ON shorts_likes TO anon;
GRANT ALL PRIVILEGES ON shorts_likes TO authenticated;
GRANT SELECT ON shorts_comments TO anon;
GRANT ALL PRIVILEGES ON shorts_comments TO authenticated;
GRANT SELECT ON shorts_views TO anon;
GRANT ALL PRIVILEGES ON shorts_views TO authenticated;