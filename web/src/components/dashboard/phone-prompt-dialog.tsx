"use client";

import { useState } from "react";
import { Loader2 } from "lucide-react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { useUpdatePhone } from "@/lib/queries/profile";

const DISMISS_KEY = "loksewaplus:phone-prompt-dismissed";
const REPROMPT_AFTER_MS = 3 * 24 * 60 * 60 * 1000;

/** True unless the user skipped the prompt within the last few days. */
export function shouldAskForPhone() {
  try {
    const at = Number(window.localStorage.getItem(DISMISS_KEY));
    return !at || Date.now() - at > REPROMPT_AFTER_MS;
  } catch {
    return true;
  }
}

const PHONE_RE = /^9\d{9}$/;
const clean = (value: string) => value.replace(/\D/g, "").slice(0, 10);

export function PhonePromptDialog({ userId, onClose }: { userId: string; onClose: () => void }) {
  const updatePhone = useUpdatePhone();
  const [phone, setPhone] = useState("");

  const canSave = PHONE_RE.test(phone);

  function skip() {
    try {
      window.localStorage.setItem(DISMISS_KEY, String(Date.now()));
    } catch {}
    onClose();
  }

  function save(e: React.FormEvent) {
    e.preventDefault();
    if (!canSave) return;
    updatePhone.mutate({ userId, phone }, { onSuccess: onClose });
  }

  return (
    <Dialog open onOpenChange={(next) => { if (!next) skip(); }}>
      <DialogContent showClose={false}>
        <DialogHeader>
          <DialogTitle>Add your mobile number</DialogTitle>
          <DialogDescription>
            Used only to reach you about your account and exam updates — never shown to other users.
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={save} className="space-y-3">
          <div className="space-y-1.5">
            <label htmlFor="pp-phone" className="text-sm font-medium">Mobile number</label>
            <Input
              id="pp-phone"
              type="tel"
              inputMode="numeric"
              value={phone}
              onChange={(e) => setPhone(clean(e.target.value))}
              maxLength={10}
              autoFocus
              autoComplete="tel"
              placeholder="98XXXXXXXX"
            />
            {phone.length > 0 && !canSave && (
              <p className="text-xs text-wrong-fg">Enter a valid 10-digit mobile number.</p>
            )}
          </div>
          {updatePhone.isError && (
            <p className="text-sm text-wrong-fg">Couldn&apos;t save your number. Please try again.</p>
          )}
          <div className="flex items-center justify-between gap-3 pt-2">
            <Button type="button" variant="ghost" size="sm" onClick={skip} disabled={updatePhone.isPending}>
              Maybe later
            </Button>
            <Button type="submit" size="sm" disabled={!canSave || updatePhone.isPending}>
              {updatePhone.isPending && <Loader2 className="size-3.5 animate-spin" />}
              Save number
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
