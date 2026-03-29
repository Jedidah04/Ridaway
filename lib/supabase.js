import AsyncStorage from '@react-native-async-storage/async-storage';
import { createClient } from '@supabase/supabase-js';

const supabaseUrl = 'https://zcnehiogvayppwqbfdpg.supabase.co';
const supabaseAnonKey = 'sb_publishable_Ewmc34UiAmO_OjYKChtjYQ_pbqCZpvr';
export const supabase = createClient(supabaseUrl, supabaseAnonKey, {
  auth: {
    storage: AsyncStorage,
    autoRefreshToken: true,
    persistSession: true,
    detectSessionInUrl: false,
  },
});