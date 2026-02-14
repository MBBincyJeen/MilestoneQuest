import { createClient } from '@supabase/supabase-js';
import AsyncStorage from '@react-native-async-storage/async-storage';

const SUPABASE_URL = 'https://kespbdwbnesdlxwymfid.supabase.co';  
const SUPABASE_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Imtlc3BiZHdibmVzZGx4d3ltZmlkIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjMwNDIzMTIsImV4cCI6MjA3ODYxODMxMn0.1FCLudRUxhMWldpZwd6CLhgzX3ITmOyJe6byOdcm_1U';                    // replace this

export const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
  auth: {
    storage: AsyncStorage,
    autoRefreshToken: true,
    persistSession: true,
    detectSessionInUrl: false,
  },
});