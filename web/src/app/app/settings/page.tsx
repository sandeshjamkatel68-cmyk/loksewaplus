"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Camera, ChevronRight, Loader2 } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { LanguageToggle } from "@/components/app-shell/language-toggle";
import { useCurrentProfile, useUploadAvatar } from "@/lib/queries/profile";
import { useMfaFactors, useUnenrollMfa } from "@/lib/queries/mfa";
import { useTheme, type ThemeChoice } from "@/lib/theme-context";
import { cn } from "@/lib/utils";

function Row({ label, right }: { label: string; right?: React.ReactNode }) {
  return (
    <div className="flex items-center justify-between border-b border-border px-4 py-3.5 last:border-0">
      <span className="text-sm font-medium">{label}</span>
      <div className="flex items-center gap-2 text-sm text-muted-foreground">
        {right}
        <ChevronRight className="size-4" />
      </div>
    </div>
  );
}

export default function SettingsPage() {
  const router = useRouter();
  const { profile, user, isLoading, signOut, refreshProfile } = useCurrentProfile();
  const { theme, setTheme } = useTheme();
  const { uploadAvatar } = useUploadAvatar();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);

  const { data: mfaFactors } = useMfaFactors();
  const unenrollMfa = useUnenrollMfa();
  const verifiedFactor = mfaFactors?.find((f) => f.status === "verified");

  const displayName = profile
    ? [profile.first_name, profile.last_name].filter(Boolean).join(" ") || "Student"
    : "";

  async function handleSignOut() {
    await signOut();
    router.push("/");
  }

  async function handleAvatarChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file || !user) return;

    if (!file.type.startsWith("image/")) {
      setUploadError("Please choose an image file.");
      return;
    }
    if (file.size > 2 * 1024 * 1024) {
      setUploadError("Image must be under 2MB.");
      return;
    }

    setUploadError(null);
    setUploading(true);
    try {
      await uploadAvatar(user.id, file);
      await refreshProfile();
    } catch (err) {
      setUploadError((err as Error).message);
    } finally {
      setUploading(false);
    }
  }

  return (
    <div className="mx-auto max-w-2xl space-y-5">
      <h1 className="font-headline text-2xl font-semibold sm:text-3xl">Settings</h1>

      <div className="flex flex-col items-center gap-2 py-4 text-center">
        {isLoading ? (
          <Loader2 className="size-6 animate-spin text-muted-foreground" />
        ) : (
          <>
            <div className="relative">
              <Avatar className="size-20">
                {profile?.avatar_url && <AvatarImage src={profile.avatar_url} alt={displayName} />}
                <AvatarFallback className="text-2xl">
                  {(displayName || user?.email || "?").charAt(0).toUpperCase()}
                </AvatarFallback>
              </Avatar>
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                disabled={uploading}
                className="absolute -bottom-1 -right-1 flex size-7 items-center justify-center rounded-full border-2 border-background bg-ink text-paper disabled:opacity-50"
                aria-label="Change profile picture"
              >
                {uploading ? <Loader2 className="size-3.5 animate-spin" /> : <Camera className="size-3.5" />}
              </button>
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                className="hidden"
                onChange={handleAvatarChange}
              />
            </div>
            {uploadError && <p className="text-xs text-wrong">{uploadError}</p>}
            <p className="font-headline text-lg font-semibold">{displayName || user?.email}</p>
            <p className="text-sm text-muted-foreground">{user?.email}</p>
            <div className="flex items-center gap-2">
              <Badge className="uppercase">{profile?.role ?? "student"}</Badge>
              <span className="font-data text-sm font-semibold">
                {(profile?.xp ?? 0).toLocaleString()} XP
              </span>
            </div>
          </>
        )}
      </div>

      <Card className="overflow-hidden p-0">
        <p className="bg-muted px-4 py-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
          Account
        </p>
        <Row label="Edit profile" />
        <Row label="Change password" />
        <div className="flex items-center justify-between border-b border-border px-4 py-3.5 last:border-0">
          <span className="text-sm font-medium">Two-factor authentication</span>
          {verifiedFactor ? (
            <div className="flex items-center gap-2">
              <Badge variant="success">Enabled</Badge>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => unenrollMfa.mutate(verifiedFactor.id)}
                disabled={unenrollMfa.isPending}
              >
                {unenrollMfa.isPending && <Loader2 className="size-3.5 animate-spin" />} Disable
              </Button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => router.push("/mfa")}
              className="flex items-center gap-2 text-sm text-muted-foreground"
            >
              <Badge variant="outline">Not enabled</Badge>
              <ChevronRight className="size-4" />
            </button>
          )}
        </div>
        <Row label="Active sessions" />
      </Card>

      <Card className="overflow-hidden p-0">
        <p className="bg-muted px-4 py-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
          Preferences
        </p>
        <div className="flex items-center justify-between px-4 py-3.5">
          <span className="text-sm font-medium">Language</span>
          <LanguageToggle />
        </div>
        <div className="flex items-center justify-between border-t border-border px-4 py-3.5">
          <span className="text-sm font-medium">Theme</span>
          <div className="flex gap-1 rounded-full border border-border p-0.5 text-xs">
            {(["light", "dark", "system"] as ThemeChoice[]).map((t) => (
              <button
                key={t}
                onClick={() => setTheme(t)}
                className={cn(
                  "rounded-full px-2.5 py-1 capitalize",
                  theme === t ? "bg-ink text-paper" : "text-muted-foreground",
                )}
              >
                {t}
              </button>
            ))}
          </div>
        </div>
        <Row label="Daily study reminder" right={<span>08:00 AM</span>} />
      </Card>

      <Button variant="secondary" className="w-full" onClick={handleSignOut}>
        Sign out
      </Button>
      <Button variant="destructive" className="w-full">Delete account</Button>
    </div>
  );
}
