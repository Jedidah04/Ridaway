import { useState, useEffect } from 'react';
import { supabase } from '../lib/supabase';

export function useProfile() {
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchProfile();
  }, []);

  const fetchProfile = async () => {
  try {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;

    const { data, error } = await supabase
      .from('profiles')
      .select('*')
      .eq('id', user.id)
      .maybeSingle(); // ← change from .single() to .maybeSingle()

    if (error) throw error;

    if (!data) {
      // Profile doesn't exist yet — create it
      const { data: newProfile, error: insertError } = await supabase
        .from('profiles')
        .insert({ id: user.id, email: user.email, role: 'passenger' })
        .select()
        .single();

      if (insertError) throw insertError;
      setProfile({ ...newProfile, email: user.email });
    } else {
      setProfile({ ...data, email: user.email });
    }
  } catch (e) {
    console.error('Profile fetch error:', e);
  } finally {
    setLoading(false);
  }
};

  const updateProfile = async (updates) => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      const { error } = await supabase
        .from('profiles')
        .update(updates)
        .eq('id', user.id);

      if (error) throw error;
      setProfile(prev => ({ ...prev, ...updates }));
      return true;
    } catch (e) {
      console.error('Profile update error:', e);
      return false;
    }
  };

  return { profile, loading, updateProfile, fetchProfile };
}