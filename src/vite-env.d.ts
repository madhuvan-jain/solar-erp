/// <reference types="vite/client" />
interface ImportMetaEnv {
  readonly VITE_SUPABASE_URL?: string;
  readonly VITE_SUPABASE_ANON_KEY?: string;
  /** Reserved for a future release that enables SMS mobile verification and phone password recovery. */
  readonly VITE_PHONE_OTP?: string;
  /** The live website address (e.g. https://app.example.in). The Android app uses it for links in emails. */
  readonly VITE_PUBLIC_URL?: string;
}
