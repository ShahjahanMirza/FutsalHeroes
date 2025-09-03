-- Update handle_new_user function to also create player profile

CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  -- Create profile
  INSERT INTO public.profiles (id, email, full_name)
  VALUES (
    NEW.id,
    NEW.email,
    COALESCE(NEW.raw_user_meta_data->>'full_name', '')
  );
  
  -- Create player profile if full_name is provided
  IF COALESCE(NEW.raw_user_meta_data->>'full_name', '') != '' THEN
    INSERT INTO public.players (
      user_id, 
      name, 
      username, 
      position, 
      level,
      bio,
      created_at
    ) VALUES (
      NEW.id,
      COALESCE(NEW.raw_user_meta_data->>'full_name', ''),
      LOWER(REPLACE(COALESCE(NEW.raw_user_meta_data->>'full_name', ''), ' ', '')),
      'midfielder', -- default position
      1, -- starting level
      'New player ready to play!',
      NOW()
    );
  END IF;
  
  -- Create notification preferences
  INSERT INTO public.notification_preferences (
    user_id,
    match_invitations,
    team_updates,
    goal_celebrations,
    weekly_summary,
    created_at
  ) VALUES (
    NEW.id,
    true,
    true,
    true,
    true,
    NOW()
  ) ON CONFLICT (user_id) DO NOTHING;
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;