import { SUPABASE_URL, SUPABASE_ANON_KEY } from '../supabase-config.js';

let clientPromise;

export async function getSupabase() {
  if (!SUPABASE_URL || !SUPABASE_ANON_KEY) return null;
  if (!clientPromise) {
    clientPromise = import('https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.117.3/+esm')
      .then(({ createClient }) => createClient(SUPABASE_URL, SUPABASE_ANON_KEY))
      .catch(error => {
        clientPromise = null;
        throw error;
      });
  }
  return clientPromise;
}
