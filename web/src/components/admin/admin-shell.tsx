"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Bell, HelpCircle, LogOut, Plus } from "lucide-react";
import { adminNav } from "./admin-nav-items";
import { AdminSearch } from "./admin-search";
import { cn } from "@/lib/utils";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { LanguageToggle } from "@/components/app-shell/language-toggle";
import { useCurrentProfile } from "@/lib/queries/profile";
import { useT } from "@/lib/i18n/language-context";

const ADMIN_SHELL_STRINGS = {
  brandName: { en: "Loksewa Plus", ne: "लोकसेवा प्लस" },
  brandSubtitle: { en: "Admin Panel", ne: "प्रशासकीय प्यानल" },
  newQuestion: { en: "New Question", ne: "नयाँ प्रश्न थप्नुहोस्" },
  help: { en: "Help", ne: "मद्दत" },
  logOut: { en: "Log out", ne: "बाहिरिनुहोस्" },
};

export function AdminShell({ children, title }: { children: React.ReactNode; title: string }) {
  const pathname = usePathname();
  const router = useRouter();
  const { profile, user, signOut } = useCurrentProfile();
  const { language } = useT();
  const s = (key: keyof typeof ADMIN_SHELL_STRINGS) => ADMIN_SHELL_STRINGS[key][language];
  const initial = (profile?.first_name || user?.email || "A").charAt(0).toUpperCase();
  const fullName = [profile?.first_name, profile?.last_name].filter(Boolean).join(" ");

  async function handleLogout() {
    await signOut();
    router.push("/");
  }

  return (
    <div className="flex min-h-screen bg-paper">
      <aside className="sticky top-0 hidden h-screen w-64 shrink-0 flex-col bg-ink px-4 py-6 text-paper lg:flex">
        <Link href="/admin" className="mb-6 px-2">
          <p className="font-headline text-lg font-semibold">{s("brandName")}</p>
          <p className="text-xs text-paper/50">{s("brandSubtitle")}</p>
        </Link>

        <Button asChild variant="primary" className="mb-6 justify-start">
          <Link href="/admin/questions/new">
            <Plus className="size-4" /> {s("newQuestion")}
          </Link>
        </Button>

        <nav className="flex-1 space-y-1">
          {adminNav.map(({ href, label, labelNe, icon: Icon }) => {
            const active = pathname === href || (href !== "/admin" && pathname.startsWith(href));
            return (
              <Link
                key={href}
                href={href}
                className={cn(
                  "flex items-center gap-3 rounded-lg border-l-2 px-3 py-2.5 text-sm font-medium transition-colors",
                  active
                    ? "border-secondary bg-white/10 text-paper"
                    : "border-transparent text-paper/70 hover:border-white/20 hover:bg-white/5 hover:text-paper",
                )}
              >
                <Icon className="size-4" /> {language === "ne" ? labelNe : label}
              </Link>
            );
          })}
        </nav>

        <div className="space-y-1 border-t border-white/10 pt-3 text-sm text-paper/70">
          <Link href="/admin/help" className="flex items-center gap-3 rounded-lg px-3 py-2 hover:bg-white/10">
            <HelpCircle className="size-4" /> {s("help")}
          </Link>
          <button
            type="button"
            onClick={handleLogout}
            className="flex w-full items-center gap-3 rounded-lg px-3 py-2 text-left hover:bg-white/10"
          >
            <LogOut className="size-4" /> {s("logOut")}
          </button>
        </div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex items-center gap-4 border-b border-border bg-card px-4 py-3 sm:px-6">
          <AdminSearch />
          <h1 className="font-headline text-lg font-semibold lg:hidden">{title}</h1>
          <div className="ml-auto flex items-center gap-3">
            <LanguageToggle />
            <button
              type="button"
              disabled
              title="Notifications are coming soon"
              className="flex size-9 items-center justify-center rounded-full border border-border opacity-50"
            >
              <Bell className="size-4" />
            </button>
            <Avatar className="size-9">
              {profile?.avatar_url && <AvatarImage src={profile.avatar_url} alt={fullName} />}
              <AvatarFallback>{initial}</AvatarFallback>
            </Avatar>
          </div>
        </header>
        <main className="flex-1 px-4 py-6 sm:px-6">
          <h1 className="mb-5 hidden font-headline text-2xl font-semibold lg:block">{title}</h1>
          {children}
        </main>
      </div>
    </div>
  );
}
