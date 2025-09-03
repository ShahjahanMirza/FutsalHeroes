-- Update handle_new_user function to use all signup metadata
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger AS $$
BEGIN
  -- Insert into profiles table
  INSERT INTO public.profiles (id, email, full_name)
  VALUES (
    new.id,
    new.email,
    COALESCE(new.raw_user_meta_data->>'full_name', '')
  );

  -- Insert into players table if we have the required metadata
  IF new.raw_user_meta_data->>'full_name' IS NOT NULL 
     AND new.raw_user_meta_data->>'username' IS NOT NULL 
     AND new.raw_user_meta_data->>'city' IS NOT NULL 
     AND new.raw_user_meta_data->>'position' IS NOT NULL THEN
    
    INSERT INTO public.players (
      user_id,
      name,
      username,
      position,
      level,
      city,
      country,
      bio,
      created_at
    ) VALUES (
      new.id,
      new.raw_user_meta_data->>'full_name',
      new.raw_user_meta_data->>'username',
      new.raw_user_meta_data->>'position',
      'Beginner',
      new.raw_user_meta_data->>'city',
      'Unknown',
      'New player on FutsalHeroes',
      now()
    );
  END IF;

  -- Insert default notification preferences
  INSERT INTO public.notification_preferences (user_id)
  VALUES (new.id);

  RETURN new;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;