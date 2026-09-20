"use client";

import { useState } from "react";
import { Loader2 } from "lucide-react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { useUpdateProfile } from "@/lib/queries/profile";

const DISMISS_KEY = "loksewaplus:name-prompt-dismissed";
const REPROMPT_AFTER_MS = 3 * 24 * 60 * 60 * 1000;

/** True unless the user skipped the prompt within the last few days. */
export function shouldAskForName() {
  try {
    const at = Number(window.localStorage.getItem(DISMISS_KEY));
    return !at || Date.now() - at > REPROMPT_AFTER_MS;
  } catch {
    return true;
  }
}

// Names appear on rankings and in groups; digits are never part of them.
const clean = (value: string) => value.replace(/[0-9०-९]+/g, "").replace(/\s+/g, " ").trimStart();

export function NamePromptDialog({ userId, onClose }: { userId: string; onClose: () => void }) {
  const updateProfile = useUpdateProfile();
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");

  const canSave = clean(firstName).trim().length > 0;

  function skip() {
    try {
      window.localStorage.setItem(DISMISS_KEY, String(Date.now()));
    } catch {}
    onClose();
  }

  function save(e: React.FormEvent) {
    e.preventDefault();
    if (!canSave) return;
    updateProfile.mutate(
      { userId, firstName: clean(firstName).trim(), lastName: clean(lastName).trim() },
      { onSuccess: onClose },
    );
  }

  return (
    <Dialog open onOpenChange={(next) => { if (!next) skip(); }}>
      <DialogContent showClose={false}>
        <DialogHeader>
          <DialogTitle>What should we call you?</DialogTitle>
          <DialogDescription>
            This is the name other aspirants see on the rankings and in study groups. Right now you appear as an
            anonymous learner.
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={save} className="space-y-3">
          <div className="space-y-1.5">
            <label htmlFor="np-first" className="text-sm font-medium">First name</label>
            <Input
              id="np-first"
              value={firstName}
              onChange={(e) => setFirstName(clean(e.target.value))}
              maxLength={40}
              autoFocus
              autoComplete="given-name"
              placeholder="e.g. Sita"
            />
          </div>
          <div className="space-y-1.5">
            <label htmlFor="np-last" className="text-sm font-medium">Last name (optional)</label>
            <Input
              id="np-last"
              value={lastName}
              onChange={(e) => setLastName(clean(e.target.value))}
              maxLength={40}
              autoComplete="family-name"
              placeholder="e.g. Sharma"
            />
          </div>
          {updateProfile.isError && (
            <p className="text-sm text-wrong-fg">Couldn&apos;t save your name. Please try again.</p>
          )}
          <div className="flex items-center justify-between gap-3 pt-2">
            <Button type="button" variant="ghost" size="sm" onClick={skip} disabled={updateProfile.isPending}>
              Maybe later
            </Button>
            <Button type="submit" size="sm" disabled={!canSave || updateProfile.isPending}>
              {updateProfile.isPending && <Loader2 className="size-3.5 animate-spin" />}
              Save name
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
