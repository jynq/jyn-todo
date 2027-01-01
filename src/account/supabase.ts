import { createClient } from '@supabase/supabase-js'

const url = import.meta.env.VITE_SUPABASE_URL
const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY

/** Without the settings the app works without accounts. */
export const supabase =
  url && anonKey
    ? createClient(url, anonKey, {
        db: { schema: 'jyn_todo', retry: false }, // the sync service tries again by itself
        auth: { detectSessionInUrl: false, storageKey: 'jyn-todo-session' },
      })
    : null
