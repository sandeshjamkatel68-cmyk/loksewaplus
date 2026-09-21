"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { CloudUpload, CheckCircle2, X } from "lucide-react";
import { useOnlineStatus } from "@/lib/hooks/use-online-status";
import { getPendingAttempts, getSyncedAttempts, dismissSyncedAttempt, syncPendingAttempts } from "@/lib/offline/sync";
import { useCurrentProfile } from "@/lib/queries/profile";
import type { PendingAttempt } from "@/lib/offline/types";

/**
 * Mounted once, app-wide: syncs offline-completed attempts the moment
 * connectivity returns (and once on mount, in case the app opened
 * already online with a backlog), and surfaces the result. Real
 * grading only ever happens through this sync, never on-device.
 */
export function OfflineSyncBanner() {
  const isOnline = useOnlineStatus();
  const { user } = useCurrentProfile();
  const [pendingCount, setPendingCount] = useState(0);
  const [syncing, setSyncing] = useState(false);
  const [justSynced, setJustSynced] = useState<PendingAttempt[]>([]);

  useEffect(() => {
    getPendingAttempts().then((p) => setPendingCount(p.length));
  }, []);

  useEffect(() => {
    if (!isOnline || !user) return;
    let cancelled = false;
    (async () => {
      const pending = await getPendingAttempts();
      if (pending.length === 0) return;
      setSyncing(true);
      await syncPendingAttempts();
      if (cancelled) return;
      setSyncing(false);
      const [stillPending, synced] = await Promise.all([getPendingAttempts(), getSyncedAttempts()]);
      setPendingCount(stillPending.length);
      setJustSynced(synced);
    })();
    return () => {
      cancelled = true;
    };
  }, [isOnline, user]);

  if (syncing) {
    return (
      <div className="flex items-center justify-center gap-2 bg-secondary/10 px-4 py-2 text-center text-sm font-medium text-secondary-fg">
        <CloudUpload className="size-4 shrink-0 animate-pulse" /> Syncing offline practice and grading your results...
      </div>
    );
  }

  if (justSynced.length === 0) {
    if (pendingCount === 0) return null;
    return (
      <div className="flex items-center justify-center gap-2 bg-flag/10 px-4 py-2 text-center text-sm font-medium text-flag-fg">
        <CloudUpload className="size-4 shrink-0" />
        {pendingCount} offline attempt{pendingCount === 1 ? "" : "s"} saved, will sync when you&apos;re back online.
      </div>
    );
  }

  return (
    <div className="flex flex-wrap items-center justify-center gap-x-3 gap-y-1 bg-correct/10 px-4 py-2 text-center text-sm font-medium text-correct-fg">
      <CheckCircle2 className="size-4 shrink-0" />
      <span>
        {justSynced.length} offline attempt{justSynced.length === 1 ? "" : "s"} graded.
      </span>
      <span className="flex flex-wrap items-center justify-center gap-2">
        {justSynced.map((a) => (
          <Link
            key={a.id}
            href={`/app/result/${a.syncedAttemptId}`}
            className="underline hover:no-underline"
            onClick={() => dismissSyncedAttempt(a.id)}
          >
            {a.setTitleEn}
          </Link>
        ))}
      </span>
      <button
        type="button"
        aria-label="Dismiss"
        onClick={() => {
          justSynced.forEach((a) => dismissSyncedAttempt(a.id));
          setJustSynced([]);
        }}
        className="text-correct-fg/70 hover:text-correct-fg"
      >
        <X className="size-4" />
      </button>
    </div>
  );
}
