-- Create shorts table with all required columns including duration
CREATE TABLE IF NOT EXISTS shorts (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  description TEXT,
  video_url TEXT NOT NULL,
  thumbnail_url TEXT,
  duration INTEGER NOT NULL DEFAULT 0, -- Duration in seconds
  file_size BIGINT DEFAULT 0, -- File size in bytes
  views INTEGER DEFAULT 0,
  likes INTEGER DEFAULT 0,
  comments INTEGER DEFAULT 0,
  shares INTEGER DEFAULT 0,
  is_active BOOLEAN DEFAULT true,
  is_public BOOLEAN DEFAULT true,
  is_featured BOOLEAN DEFAULT false,
  tags TEXT[],
  location TEXT,
  team_id UUID REFERENCES teams(id) ON DELETE SET NULL,
  match_id UUID REFERENCES matches(id) ON DELETE SET NULL,
  upload_status TEXT DEFAULT 'completed' CHECK (upload_status IN ('uploading', 'processing', 'completed', 'failed')),
  processing_status TEXT DEFAULT 'completed' CHECK (processing_status IN ('pending', 'processing', 'completed', 'failed')),
  quality TEXT DEFAULT 'hd' CHECK (quality IN ('sd', 'hd', '4k')),
  format TEXT DEFAULT 'mp4',
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create shorts_likes table for tracking user likes
CREATE TABLE IF NOT EXISTS shorts_likes (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  short_id UUID REFERENCES shorts(id) ON DELETE CASCADE,
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  UNIQUE(short_id, user_id)
);

-- Create shorts_comments table for comments
CREATE TABLE IF NOT EXISTS shorts_comments (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  short_id UUID REFERENCES shorts(id) ON DELETE CASCADE,
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  comment TEXT NOT NULL,
  parent_comment_id UUID REFERENCES shorts_comments(id) ON DELETE CASCADE,
  likes INTEGER DEFAULT 0,
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create shorts_views table for tracking views
CREATE TABLE IF NOT EXISTS shorts_views (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  short_id UUID REFERENCES shorts(id) ON DELETE CASCADE,
  user_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  ip_address INET,
  user_agent TEXT,
  watch_duration INTEGER DEFAULT 0, -- Duration watched in seconds
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  UNIQUE(short_id, user_id, DATE(created_at))
);

-- Create indexes for better performance
CREATE INDEX IF NOT EXISTS idx_shorts_user_id ON shorts(user_id);
CREATE INDEX IF NOT EXISTS idx_shorts_team_id ON shorts(team_id);
CREATE INDEX IF NOT EXISTS idx_shorts_match_id ON shorts(match_id);
CREATE INDEX IF NOT EXISTS idx_shorts_is_active ON shorts(is_active);
CREATE INDEX IF NOT EXISTS idx_shorts_is_public ON shorts(is_public);
CREATE INDEX IF NOT EXISTS idx_shorts_is_featured ON shorts(is_featured);
CREATE INDEX IF NOT EXISTS idx_shorts_created_at ON shorts(created_at);
CREATE INDEX IF NOT EXISTS idx_shorts_views ON shorts(views);
CREATE INDEX IF NOT EXISTS idx_shorts_likes ON shorts(likes);
CREATE INDEX IF NOT EXISTS idx_shorts_duration ON shorts(duration);
CREATE INDEX IF NOT EXISTS idx_shorts_upload_status ON shorts(upload_status);
CREATE INDEX IF NOT EXISTS idx_shorts_processing_status ON shorts(processing_status);
CREATE INDEX IF NOT EXISTS idx_shorts_tags ON shorts USING GIN(tags);

CREATE INDEX IF NOT EXISTS idx_shorts_likes_short_id ON shorts_likes(short_id);
CREATE INDEX IF NOT EXISTS idx_shorts_likes_user_id ON shorts_likes(user_id);
CREATE INDEX IF NOT EXISTS idx_shorts_likes_created_at ON shorts_likes(created_at);

CREATE INDEX IF NOT EXISTS idx_shorts_comments_short_id ON shorts_comments(short_id);
CREATE INDEX IF NOT EXISTS idx_shorts_comments_user_id ON shorts_comments(user_id);
CREATE INDEX IF NOT EXISTS idx_shorts_comments_parent_id ON shorts_comments(parent_comment_id);
CREATE INDEX IF NOT EXISTS idx_shorts_comments_created_at ON shorts_comments(created_at);
CREATE INDEX IF NOT EXISTS idx_shorts_comments_is_active ON shorts_comments(is_active);

CREATE INDEX IF NOT EXISTS idx_shorts_views_short_id ON shorts_views(short_id);
CREATE INDEX IF NOT EXISTS idx_shorts_views_user_id ON shorts_views(user_id);
CREATE INDEX IF NOT EXISTS idx_shorts_views_created_at ON shorts_views(created_at);
CREATE INDEX IF NOT EXISTS idx_shorts_views_ip_address ON shorts_views(ip_address);

-- Create triggers for updated_at timestamps
DROP TRIGGER IF EXISTS update_shorts_updated_at ON shorts;
CREATE TRIGGER update_shorts_updated_at
  BEFORE UPDATE ON shorts
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

DROP TRIGGER IF EXISTS update_shorts_comments_updated_at ON shorts_comments;
CREATE TRIGGER update_shorts_comments_updated_at
  BEFORE UPDATE ON shorts_comments
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- Function to update shorts statistics
CREATE OR REPLACE FUNCTION update_shorts_stats()
RETURNS TRIGGER AS $$
BEGIN
  IF TG_TABLE_NAME = 'shorts_likes' THEN
    IF TG_OP = 'INSERT' THEN
      UPDATE shorts SET likes = likes + 1 WHERE id = NEW.short_id;
    ELSIF TG_OP = 'DELETE' THEN
      UPDATE shorts SET likes = likes - 1 WHERE id = OLD.short_id;
    END IF;
  ELSIF TG_TABLE_NAME = 'shorts_comments' THEN
    IF TG_OP = 'INSERT' AND NEW.is_active = true THEN
      UPDATE shorts SET comments = comments + 1 WHERE id = NEW.short_id;
    ELSIF TG_OP = 'UPDATE' THEN
      IF OLD.is_active = true AND NEW.is_active = false THEN
        UPDATE shorts SET comments = comments - 1 WHERE id = NEW.short_id;
      ELSIF OLD.is_active = false AND NEW.is_active = true THEN
        UPDATE shorts SET comments = comments + 1 WHERE id = NEW.short_id;
      END IF;
    ELSIF TG_OP = 'DELETE' AND OLD.is_active = true THEN
      UPDATE shorts SET comments = comments - 1 WHERE id = OLD.short_id;
    END IF;
  ELSIF TG_TABLE_NAME = 'shorts_views' THEN
    IF TG_OP = 'INSERT' THEN
      UPDATE shorts SET views = views + 1 WHERE id = NEW.short_id;
    END IF;
  END IF;
  
  IF TG_OP = 'DELETE' THEN
    RETURN OLD;
  ELSE
    RETURN NEW;
  END IF;
END;
$$ LANGUAGE plpgsql;

-- Create triggers for updating statistics
DROP TRIGGER IF EXISTS update_shorts_likes_stats ON shorts_likes;
CREATE TRIGGER update_shorts_likes_stats
  AFTER INSERT OR DELETE ON shorts_likes
  FOR EACH ROW EXECUTE FUNCTION update_shorts_stats();

DROP TRIGGER IF EXISTS update_shorts_comments_stats ON shorts_comments;
CREATE TRIGGER update_shorts_comments_stats
  AFTER INSERT OR UPDATE OR DELETE ON shorts_comments
  FOR EACH ROW EXECUTE FUNCTION update_shorts_stats();

DROP TRIGGER IF EXISTS update_shorts_views_stats ON shorts_views;
CREATE TRIGGER update_shorts_views_stats
  AFTER INSERT ON shorts_views
  FOR EACH ROW EXECUTE FUNCTION update_shorts_stats();