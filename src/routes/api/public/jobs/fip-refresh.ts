import { createFileRoute } from "@tanstack/react-router";

import { authenticateCronRequest } from "@/integrations/supabase/cron-auth";
import { readSaved, refreshFip } from "@/lib/fip.server";

// Called by the scheduled job every 6 hours to keep the saved FIP data fresh.
export const Route = createFileRoute("/api/public/jobs/fip-refresh")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const authFailure = await authenticateCronRequest(request);
        if (authFailure) return authFailure;
        try {
          const saved = await readSaved();
          const snapshot = await refreshFip(saved, saved ? "partial" : "full");
          return Response.json({ success: true, fetchedAt: snapshot.fetchedAt });
        } catch (error) {
          console.error("Scheduled FIP refresh failed:", error);
          return Response.json({ success: false }, { status: 502 });
        }
      },
    },
  },
});
