import { createClient, type SupabaseClient } from '@supabase/supabase-js'

const url = import.meta.env.VITE_SUPABASE_URL?.trim()
const key = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY?.trim()

// Only public publishable/anon keys may be bundled into browser code.
export const supabase: SupabaseClient | null = url && key ? createClient(url, key) : null
