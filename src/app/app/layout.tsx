import { Suspense } from "react";
import { AppShell } from "@/components/AppShell";

// The workspace lives in the visitor's browser (and Supabase when configured),
// so everything under /app renders on the client after the static shell.
export default function AppLayout({ children }: LayoutProps<"/app">) {
  return (
    <Suspense fallback={<div className="steel min-h-screen" />}>
      <AppShell>{children}</AppShell>
    </Suspense>
  );
}
