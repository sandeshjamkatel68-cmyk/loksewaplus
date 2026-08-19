"use client";

import { use, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { ChevronLeft, Loader2, Send } from "lucide-react";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useCurrentProfile } from "@/lib/queries/profile";
import {
  useGroup,
  useGroupMessages,
  useGroupResources,
  useGroupSharedQuestions,
  useSendMessage,
} from "@/lib/queries/groups";

export default function GroupChatPage({ params }: { params: Promise<{ groupId: string }> }) {
  const { groupId } = use(params);
  const [tab, setTab] = useState("chat");
  const [draft, setDraft] = useState("");
  const { user } = useCurrentProfile();

  const { data: group } = useGroup(groupId);
  const { data: messages, isLoading } = useGroupMessages(groupId);
  const sendMessage = useSendMessage(groupId);
  const { data: resources } = useGroupResources(groupId);
  const { data: sharedQuestions } = useGroupSharedQuestions(groupId);

  const scrollRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight });
  }, [messages]);

  async function handleSend() {
    if (!draft.trim()) return;
    const body = draft.trim();
    setDraft("");
    await sendMessage.mutateAsync(body);
  }

  return (
    <div className="mx-auto flex h-[calc(100vh-8.5rem)] max-w-3xl flex-col md:h-[calc(100vh-5.5rem)]">
      <div className="mb-3 flex items-center gap-3">
        <Link href="/app/groups" className="text-muted-foreground hover:text-foreground">
          <ChevronLeft className="size-5" />
        </Link>
        <Avatar className="size-9">
          <AvatarFallback>{(group?.name ?? "?").charAt(0).toUpperCase()}</AvatarFallback>
        </Avatar>
        <div>
          <p className="font-semibold leading-tight">{group?.name ?? "Loading..."}</p>
          <p className="text-xs text-muted-foreground">
            {group ? `${group.memberCount} members · Code: ${group.join_code}` : ""}
          </p>
        </div>
      </div>

      <Tabs value={tab} onValueChange={setTab} className="mb-3">
        <TabsList>
          <TabsTrigger value="chat">गफगाफ (Chat)</TabsTrigger>
          <TabsTrigger value="notes">टिपोट (Notes)</TabsTrigger>
          <TabsTrigger value="questions">प्रश्नहरू (Q)</TabsTrigger>
        </TabsList>
      </Tabs>

      {tab === "chat" && (
        <>
          <div ref={scrollRef} className="flex-1 space-y-4 overflow-y-auto rounded-xl border border-border bg-muted/30 p-4">
            {isLoading && (
              <div className="flex items-center justify-center gap-2 py-8 text-sm text-muted-foreground">
                <Loader2 className="size-4 animate-spin" /> Loading messages...
              </div>
            )}
            {!isLoading && messages && messages.length === 0 && (
              <p className="py-8 text-center text-sm text-muted-foreground">
                No messages yet — say hello to the group.
              </p>
            )}
            {messages?.map((m) => {
              const self = m.user_id === user?.id;
              const authorName = [m.author?.first_name, m.author?.last_name].filter(Boolean).join(" ") || "Member";
              return (
                <div key={m.id} className={`flex flex-col gap-1 ${self ? "items-end" : "items-start"}`}>
                  {!self && <p className="text-xs font-semibold text-muted-foreground">{authorName}</p>}
                  <div
                    className={`max-w-xs rounded-xl px-3.5 py-2.5 text-sm sm:max-w-sm ${
                      self ? "bg-ink text-paper" : "border border-border bg-card"
                    }`}
                  >
                    {m.body}
                  </div>
                </div>
              );
            })}
          </div>

          <div className="mt-3 flex items-center gap-2">
            <Input
              placeholder="Message the group..."
              className="flex-1"
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && handleSend()}
            />
            <Button size="icon" onClick={handleSend} disabled={sendMessage.isPending || !draft.trim()}>
              <Send className="size-4" />
            </Button>
          </div>
        </>
      )}

      {tab === "notes" && (
        <div className="flex-1 space-y-3 overflow-y-auto">
          {resources && resources.length === 0 && (
            <Card className="p-6 text-center text-sm text-muted-foreground">
              No notes shared yet. Uploading files is coming soon.
            </Card>
          )}
          {resources?.map((r) => (
            <Card key={r.id} className="p-4">
              <p className="text-sm font-medium">{r.title}</p>
            </Card>
          ))}
        </div>
      )}

      {tab === "questions" && (
        <div className="flex-1 space-y-3 overflow-y-auto">
          {sharedQuestions && sharedQuestions.length === 0 && (
            <Card className="p-6 text-center text-sm text-muted-foreground">
              No questions shared yet. Sharing a question from a quiz is coming soon.
            </Card>
          )}
          {sharedQuestions?.map((sq) => {
            const q = sq.questions as unknown as { question_en: string; question_ne: string } | null;
            return (
              <Card key={`${sq.group_id}-${sq.question_id}`} className="p-4">
                <p className="text-sm font-medium">{q?.question_en ?? q?.question_ne}</p>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
