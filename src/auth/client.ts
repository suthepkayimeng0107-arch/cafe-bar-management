import { createClient, type SupabaseClient } from '@supabase/supabase-js'

/** An invalid or incomplete local configuration must not prevent the app loading. */
export function createConfiguredClient(urlValue?: string, keyValue?: string): SupabaseClient | null {
  const url = urlValue?.trim()
  const key = keyValue?.trim()
  if (!url || !key) return null
  try {
    // Only public publishable/anon keys may be bundled into browser code.
    return createClient(url, key)
  } catch {
    // Do not log configuration: browser environment variables can contain sensitive data.
    return null
  }
}

export const supabase = createConfiguredClient(
  import.meta.env.VITE_SUPABASE_URL,
  import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY,
)
