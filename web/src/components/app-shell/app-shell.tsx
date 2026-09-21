import { DesktopSidebar } from "./desktop-sidebar";
import { MobileBottomNav } from "./mobile-bottom-nav";
import { TopBar } from "./top-bar";
import { OfflineBanner } from "./offline-banner";
import { OfflineSyncBanner } from "./offline-sync-banner";
import { LanguagePreferenceSync } from "@/components/language-preference-sync";

export function AppShell({
  children,
  title,
}: {
  children: React.ReactNode;
  title?: string;
}) {
  return (
    <div className="flex min-h-screen bg-background">
      <LanguagePreferenceSync />
      <DesktopSidebar />
      <div className="flex min-w-0 flex-1 flex-col md:ml-64">
        <TopBar title={title} />
        <OfflineBanner />
        <OfflineSyncBanner />
        <main className="flex-1 pb-20 md:pb-0">
          <div className="mx-auto w-full max-w-[1600px] px-4 py-6 sm:px-8 sm:py-8">{children}</div>
        </main>
        <MobileBottomNav />
      </div>
    </div>
  );
}
