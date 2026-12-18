import { useTranslation } from "react-i18next";
import { useEffect, useRef, useState } from "react";

import { authApi } from "../api/endpoints";

/* Minimal typing for Google Identity Services (loaded from accounts.google.com). */
interface GoogleId {
  initialize(options: {
    client_id: string;
    callback: (response: { credential: string }) => void;
  }): void;
  renderButton(element: HTMLElement, options: Record<string, unknown>): void;
}
declare global {
  interface Window {
    google?: { accounts: { id: GoogleId } };
  }
}

let scriptPromise: Promise<void> | null = null;
function loadGoogleScript(): Promise<void> {
  scriptPromise ??= new Promise((resolve, reject) => {
    const script = document.createElement("script");
    script.src = "https://accounts.google.com/gsi/client";
    script.async = true;
    script.onload = () => resolve();
    script.onerror = () => reject(new Error("Google script failed to load"));
    document.head.appendChild(script);
  });
  return scriptPromise;
}

/**
 * "Sign in with Google". Google gives us an ID token (credential); onCredential sends it
 * to our backend, which checks it and returns our own JWT pair.
 * Hidden when the backend has no GOOGLE_CLIENT_ID configured.
 */
export function GoogleButton({ onCredential }: { onCredential: (credential: string) => void }) {
  const { t, i18n } = useTranslation();
  const ref = useRef<HTMLDivElement>(null);
  const [clientId, setClientId] = useState<string | null>(null);
  const callback = useRef(onCredential);
  callback.current = onCredential;

  useEffect(() => {
    authApi
      .config()
      .then((config) => setClientId(config.google_client_id || null))
      .catch(() => setClientId(null));
  }, []);

  useEffect(() => {
    if (!clientId || !ref.current) return;
    let cancelled = false;
    loadGoogleScript()
      .then(() => {
        if (cancelled || !ref.current || !window.google) return;
        window.google.accounts.id.initialize({
          client_id: clientId,
          callback: (response) => callback.current(response.credential),
        });
        window.google.accounts.id.renderButton(ref.current, {
          theme: "outline",
          size: "large",
          shape: "pill",
          text: "continue_with",
          locale: i18n.resolvedLanguage,
          width: 300,
        });
      })
      .catch(() => undefined);
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [clientId, i18n.resolvedLanguage]);

  if (!clientId) return null;
  return (
    <div className="grid gap-4">
      <div ref={ref} className="min-h-11" />
      <div className="flex items-center gap-3 text-sm text-muted">
        <span className="h-px flex-1 bg-line" />
        {t("auth.orPassword")}
        <span className="h-px flex-1 bg-line" />
      </div>
    </div>
  );
}
