SUPABASE_URL='https://eywahtfutmqzvgkyqwzz.supabase.co'
SUPABASE_ANON_KEY="eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImV5d2FodGZ1dG1xenZna3lxd3p6Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjI2MTE0OTIsImV4cCI6MjA3ODE4NzQ5Mn0.QbSCDolHsNV81LSKsE9zHgAodSbWnk2eCDkukXc-gfc"
const supabase = window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
  auth: {
      persistSession: true,
    autoRefreshToken: true,
    detectSessionInUrl: true,
  }
});


