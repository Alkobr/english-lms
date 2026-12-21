"use client";

import { useEffect } from "react";

/**
 * Invitation links from the Supabase dashboard land on the site URL with the
 * session in the URL fragment. Forward them to /auth/confirm, which completes sign-in.
 */
export function HashForwarder() {
  useEffect(() => {
    const hash = window.location.hash;
    if (hash.includes("access_token=") || hash.includes("error_description=")) {
      window.location.replace(`/auth/confirm${hash}`);
    }
  }, []);
  return null;
}
