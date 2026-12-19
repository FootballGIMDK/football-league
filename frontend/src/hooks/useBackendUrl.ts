import { useEffect, useState } from "react";

import { authApi } from "../api/endpoints";

// One request per page load: every link to the backend shares the answer.
let cached: Promise<string> | null = null;

/**
 * Absolute address of the Django site (admin, API docs).
 * The SPA may live on another domain (Vercel), where "/admin/" would be our own 404 page.
 */
export function useBackendUrl(): string {
  const [url, setUrl] = useState("");
  useEffect(() => {
    cached ??= authApi
      .config()
      .then((config) => config.backend_url)
      .catch(() => "");
    let alive = true;
    void cached.then((value) => alive && setUrl(value));
    return () => {
      alive = false;
    };
  }, []);
  return url;
}
