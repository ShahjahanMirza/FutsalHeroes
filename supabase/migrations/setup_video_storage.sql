-- Create storage bucket for video files
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'videos',
  'videos',
  true,
  104857600, -- 100MB limit
  ARRAY['video/mp4', 'video/quicktime', 'video/x-msvideo', 'video/webm']
) ON CONFLICT (id) DO NOTHING;

-- Enable RLS on shorts_videos table if not already enabled
ALTER TABLE shorts_videos ENABLE ROW LEVEL SECURITY;

-- Drop existing policies if they exist
DROP POLICY IF EXISTS "Public can view shorts videos" ON shorts_videos;
DROP POLICY IF EXISTS "Users can insert own shorts videos" ON shorts_videos;
DROP POLICY IF EXISTS "Users can update own shorts videos" ON shorts_videos;
DROP POLICY IF EXISTS "Users can delete own shorts videos" ON shorts_videos;

-- Policy for public to read shorts videos
CREATE POLICY "Public can view shorts videos" ON shorts_videos
FOR SELECT TO public
USING (is_public = true);

-- Policy for authenticated users to insert their own videos
CREATE POLICY "Users can insert own shorts videos" ON shorts_videos
FOR INSERT TO authenticated
WITH CHECK (auth.uid() = uploader_user_id);

-- Policy for users to update their own videos
CREATE POLICY "Users can update own shorts videos" ON shorts_videos
FOR UPDATE TO authenticated
USING (auth.uid() = uploader_user_id);

-- Policy for users to delete their own videos
CREATE POLICY "Users can delete own shorts videos" ON shorts_videos
FOR DELETE TO authenticated
USING (auth.uid() = uploader_user_id);

-- Enable RLS on video_likes table if not already enabled
ALTER TABLE video_likes ENABLE ROW LEVEL SECURITY;

-- Drop existing policies if they exist
DROP POLICY IF EXISTS "Public can view video likes" ON video_likes;
DROP POLICY IF EXISTS "Users can manage own video likes" ON video_likes;

-- Policy for public to read video likes
CREATE POLICY "Public can view video likes" ON video_likes
FOR SELECT TO public
USING (true);

-- Policy for authenticated users to manage their own likes
CREATE POLICY "Users can manage own video likes" ON video_likes
FOR ALL TO authenticated
USING (auth.uid() = user_id)
WITH CHECK (auth.uid() = user_id);

-- Enable RLS on video_interactions table if not already enabled
ALTER TABLE video_interactions ENABLE ROW LEVEL SECURITY;

-- Drop existing policies if they exist
DROP POLICY IF EXISTS "Public can view video interactions" ON video_interactions;
DROP POLICY IF EXISTS "Users can create video interactions" ON video_interactions;
DROP POLICY IF EXISTS "Users can update own video interactions" ON video_interactions;

-- Policy for public to read video interactions
CREATE POLICY "Public can view video interactions" ON video_interactions
FOR SELECT TO public
USING (true);

-- Policy for authenticated users to create interactions
CREATE POLICY "Users can create video interactions" ON video_interactions
FOR INSERT TO authenticated
WITH CHECK (auth.uid() = user_id);

-- Policy for users to update their own interactions
CREATE POLICY "Users can update own video interactions" ON video_interactions
FOR UPDATE TO authenticated
USING (auth.uid() = user_id);

-- Grant permissions to anon and authenticated roles
GRANT SELECT ON shorts_videos TO anon;
GRANT ALL PRIVILEGES ON shorts_videos TO authenticated;

GRANT SELECT ON video_likes TO anon;
GRANT ALL PRIVILEGES ON video_likes TO authenticated;

GRANT SELECT ON video_interactions TO anon;
GRANT ALL PRIVILEGES ON video_interactions TO authenticated;

GRANT SELECT ON premium_subscriptions TO anon;
GRANT ALL PRIVILEGES ON premium_subscriptions TO authenticated;

-- Create function to increment view count
CREATE OR REPLACE FUNCTION increment_video_views(video_id UUID)
RETURNS void AS $$
BEGIN
  UPDATE shorts_videos 
  SET views_count = views_count + 1 
  WHERE id = video_id;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Create function to toggle like
CREATE OR REPLACE FUNCTION toggle_video_like(video_id UUID, user_id UUID)
RETURNS boolean AS $$
DECLARE
  like_exists boolean;
BEGIN
  SELECT EXISTS(
    SELECT 1 FROM video_likes 
    WHERE video_id = toggle_video_like.video_id 
    AND user_id = toggle_video_like.user_id
  ) INTO like_exists;
  
  IF like_exists THEN
    DELETE FROM video_likes 
    WHERE video_id = toggle_video_like.video_id 
    AND user_id = toggle_video_like.user_id;
    
    UPDATE shorts_videos 
    SET likes_count = likes_count - 1 
    WHERE id = toggle_video_like.video_id;
    
    RETURN false;
  ELSE
    INSERT INTO video_likes (video_id, user_id) 
    VALUES (toggle_video_like.video_id, toggle_video_like.user_id);
    
    UPDATE shorts_videos 
    SET likes_count = likes_count + 1 
    WHERE id = toggle_video_like.video_id;
    
    RETURN true;
  END IF;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;