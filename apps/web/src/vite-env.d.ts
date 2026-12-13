/// <reference types="vite/client" />

interface ImportMetaEnv {
  /** Seed password for demo accounts; when set, the "Đổi vai" panel is built in (demo only, never production). */
  readonly VITE_DEMO_PASSWORD?: string;
  /** Seed admin password for the panel's admin entry (optional). */
  readonly VITE_DEMO_ADMIN_PASSWORD?: string;
}
