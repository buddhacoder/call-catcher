import { createClient } from "@/lib/supabase/server";

export async function currentOwnerId(): Promise<string | null> {
  const supabase = await createClient();
  const { data: { user }, error } = await supabase.auth.getUser();
  return !error && user ? user.id : null;
}
