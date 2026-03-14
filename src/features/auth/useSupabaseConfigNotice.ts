import { useEffect, useRef } from "react";
import { toast } from "@/components/ui/toast";
import { isSupabaseConfigured } from "@/lib/supabase";

export function useSupabaseConfigNotice() {
  const announced = useRef(false);

  useEffect(() => {
    if (isSupabaseConfigured || announced.current) return;
    announced.current = true;
    toast.warning("Supabase is not configured", {
      description:
        "Add VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY to .env, then restart the dev server.",
      timeout: 8_000,
    });
  }, []);
}
