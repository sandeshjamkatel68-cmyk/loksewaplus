import { DesktopSidebar } from "./desktop-sidebar";
import { MobileBottomNav } from "./mobile-bottom-nav";
import { TopBar } from "./top-bar";
import { OfflineBanner } from "./offline-banner";
import { OfflineSyncBanner } from "./offline-sync-banner";
import { LoginRecorder } from "./login-recorder";

export function AppShell({
  children,
  title,
}: {
  children: React.ReactNode;
  title?: string;
}) {
  return (
    <div className="flex min-h-screen bg-background">
      <LoginRecorder />
      <DesktopSidebar />
      <div className="flex min-w-0 flex-1 flex-col md:ml-64">
        <TopBar title={title} />
        <OfflineBanner />
        <OfflineSyncBanner />
        {/* Bottom padding matches the fixed MobileBottomNav's real
            height (its own content plus env(safe-area-inset-bottom)),
            not a flat guess - on phones with a tall gesture-bar inset
            a fixed pb-20 falls short and the last row of content sits
            behind the nav instead of above it. */}
        <main className="min-w-0 flex-1 overflow-x-clip pb-[calc(5rem+env(safe-area-inset-bottom))] md:pb-0">
          <div className="mx-auto w-full max-w-[1600px] px-4 py-6 sm:px-8 sm:py-8">{children}</div>
        </main>
        <MobileBottomNav />
      </div>
    </div>
  );
}
