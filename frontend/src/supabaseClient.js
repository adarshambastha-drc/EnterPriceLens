import { createClient } from '@supabase/supabase-js'

const supabaseUrl    = import.meta.env.VITE_SUPABASE_URL
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY

export const supabase = createClient(supabaseUrl, supabaseAnonKey, {
  auth: {
    detectSessionInUrl: true,   // handles #access_token in URL after OAuth redirect
    persistSession:     true,   // keeps session alive on page refresh
    flowType:           'pkce', // prevents double SIGNED_IN event in SPAs
  }
})