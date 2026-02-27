import 'react-native-url-polyfill/auto';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { createClient } from '@supabase/supabase-js';

const supabaseUrl = 'https://gfpukpxwwcedhvcatwdz.supabase.co';
const supabaseAnonKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImdmcHVrcHh3d2NlZGh2Y2F0d2R6Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzE5NTE2NTQsImV4cCI6MjA4NzUyNzY1NH0.7boYcM9zY75ynTTH4gntt_K2_Wt-EchDQB33q2A2758';

export const supabase = createClient(supabaseUrl, supabaseAnonKey, {
    auth: {
        storage: AsyncStorage,
        autoRefreshToken: true,
        persistSession: true,
        detectSessionInUrl: false,
    },
});
