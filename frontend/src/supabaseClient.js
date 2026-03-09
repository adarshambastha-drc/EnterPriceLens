// src/supabaseClient.js
import { createClient } from '@supabase/supabase-js'

const supabaseUrl = 'https://knpmgesvrzmjlzfvptgg.supabase.co'
const supabaseAnonKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImtucG1nZXN2cnptamx6ZnZwdGdnIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzMwMzY4NzIsImV4cCI6MjA4ODYxMjg3Mn0.4HR9T8KyZdOPsf7UqTZ17V5hegn40Vsla5aP4eDoU4s'

export const supabase = createClient(supabaseUrl, supabaseAnonKey)