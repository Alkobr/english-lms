"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import type { EmailOtpType } from "@supabase/supabase-js";
import { safeRedirectPath } from "@/lib/safe-redirect";
import { createClient } from "@/lib/supabase/client";


/**
 * Completes every kind of email link Supabase can send:
 *  - ?code=...                 (PKCE, e.g. password reset started in this app)
 *  - ?token_hash=...&type=...  (custom email templates)
 *  - #access_token=...         (invitations sent from the Supabase dashboard)
 * Invitations and recoveries continue to /set-password.
 */
export function ConfirmHandler({
  confirmingText,
  expiredText,
  backText,
}: {
  confirmingText: string;
  expiredText: string;
  backText: string;
}) {
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    const supabase = createClient();
    const url = new URL(window.location.href);
    const hash = new URLSearchParams(url.hash.replace(/^#/, ""));
    const query = url.searchParams;

    async function run() {
      let type = query.get("type") ?? hash.get("type");
      let ok = false;

      if (hash.get("error") || query.get("error")) {
        ok = false;
      } else if (query.get("code")) {
        ok = !(await supabase.auth.exchangeCodeForSession(query.get("code")!)).error;
        type = type ?? "recovery";
      } else if (query.get("token_hash") && type) {
        ok = !(await supabase.auth.verifyOtp({ token_hash: query.get("token_hash")!, type: type as EmailOtpType })).error;
      } else if (hash.get("access_token") && hash.get("refresh_token")) {
        ok = !(
          await supabase.auth.setSession({
            access_token: hash.get("access_token")!,
            refresh_token: hash.get("refresh_token")!,
          })
        ).error;
      }

      if (!ok) {
        setFailed(true);
        return;
      }
      const needsPassword = type === "invite" || type === "recovery";
      const target = needsPassword ? "/set-password" : safeRedirectPath(query.get("next"));
      window.location.replace(target);
    }

    void run();
  }, []);

  return (
    <div className="w-full max-w-sm rounded-xl border bg-card p-6 text-center shadow-sm">
      {failed ? (
        <div className="space-y-4">
          <p role="alert" className="text-sm text-danger">{expiredText}</p>
          <Link href="/forgot-password" className="text-sm text-primary underline-offset-4 hover:underline">
            {backText}
          </Link>
        </div>
      ) : (
        <p role="status" className="text-sm text-muted-foreground">{confirmingText}</p>
      )}
    </div>
  );
}
