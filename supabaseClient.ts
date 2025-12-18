import { createClient } from '@supabase/supabase-js';

const supabaseUrl = 'https://wpsmesphxbtptzhucfyj.supabase.co';
const supabaseKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Indwc21lc3BoeGJ0cHR6aHVjZnlqIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjU5MjgzMjgsImV4cCI6MjA4MTUwNDMyOH0.C_TOQVp2fcJEAnWWsAm0gU_alIX1phkr6mA5xadWdiM';

export const supabase = createClient(supabaseUrl, supabaseKey);
