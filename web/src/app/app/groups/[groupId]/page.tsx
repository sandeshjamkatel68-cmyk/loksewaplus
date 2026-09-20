"use client";

import { use, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { ChevronLeft, File as FileIcon, Loader2, Paperclip, Send, X } from "lucide-react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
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

function resolveAuthorName(author?: { first_name: string | null; last_name: string | null; email: string | null } | null) {
  const name = [author?.first_name, author?.last_name].filter(Boolean).join(" ");
  if (name) return name;
  if (author?.email) return author.email.split("@")[0];
  return "Group member";
}

export default function GroupChatPage({ params }: { params: Promise<{ groupId: string }> }) {
  const { groupId } = use(params);
  const [tab, setTab] = useState("chat");
  const [draft, setDraft] = useState("");
  const [attachedFile, setAttachedFile] = useState<File | null>(null);
  const [sendError, setSendError] = useState<string | null>(null);
  const { user } = useCurrentProfile();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const { data: group } = useGroup(groupId);
  const { data: messages, isLoading } = useGroupMessages(groupId);
  const sendMessage = useSendMessage(groupId);
  const { data: resources } = useGroupResources(groupId);
  const { data: sharedQuestions } = useGroupSharedQuestions(groupId);

  const scrollRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight });
  }, [messages]);

  function handleFilePick(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    if (file.size > 10 * 1024 * 1024) {
      setSendError("File must be under 10MB.");
      return;
    }
    setSendError(null);
    setAttachedFile(file);
  }

  async function handleSend() {
    if (!draft.trim() && !attachedFile) return;
    setSendError(null);
    const body = draft.trim();
    const file = attachedFile;
    setDraft("");
    setAttachedFile(null);
    try {
      await sendMessage.mutateAsync({ body, file });
    } catch (e) {
      setSendError((e as Error).message);
    }
  }

  return (
    <div className="mx-auto flex h-[calc(100vh-8.5rem)] max-w-3xl flex-col md:h-[calc(100vh-5.5rem)]">
      <div className="mb-3 flex items-center gap-3">
        <Link aria-label="Back to groups" href="/app/groups" className="text-muted-foreground hover:text-foreground">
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
          <div ref={scrollRef} className="flex-1 space-y-3 overflow-y-auto rounded-xl border border-border bg-paper p-4">
            {isLoading && (
              <div className="flex items-center justify-center gap-2 py-8 text-sm text-muted-foreground">
                <Loader2 className="size-4 animate-spin" /> Loading messages...
              </div>
            )}
            {!isLoading && messages && messages.length === 0 && (
              <p className="py-8 text-center text-sm text-muted-foreground">
                No messages yet. Say hello to the group.
              </p>
            )}
            {messages?.map((m, i) => {
              const self = m.user_id === user?.id;
              const authorName = resolveAuthorName(m.author);
              const prev = messages[i - 1];
              const showAuthor = !self && (!prev || prev.user_id !== m.user_id);
              const isImage = m.attachment_url && /\.(png|jpe?g|gif|webp)$/i.test(m.attachment_url);
              return (
                <div key={m.id} className={`flex items-end gap-2 ${self ? "flex-row-reverse" : ""}`}>
                  {!self && (
                    <Avatar className="mb-0.5 size-7 shrink-0">
                      {m.author?.avatar_url && <AvatarImage src={m.author.avatar_url} alt={authorName} />}
                      <AvatarFallback className="bg-accent/20 text-xs text-foreground">
                        {authorName.charAt(0).toUpperCase()}
                      </AvatarFallback>
                    </Avatar>
                  )}
                  {self && <div className="w-7 shrink-0" />}
                  <div className={`flex max-w-[75%] flex-col gap-1 ${self ? "items-end" : "items-start"}`}>
                    {showAuthor && <p className="px-1 text-xs font-semibold text-slate">{authorName}</p>}
                    <div
                      className={`overflow-hidden rounded-2xl text-sm shadow-sm ${
                        m.body ? (self ? "bg-secondary text-secondary-foreground" : "border border-border bg-card") : ""
                      } ${m.attachment_url && !m.body ? (self ? "bg-secondary" : "border border-border bg-card") : ""}`}
                    >
                      {m.attachment_url && (
                        isImage ? (
                          // eslint-disable-next-line @next/next/no-img-element -- user-uploaded content from Supabase Storage, not a local/static asset
                          <img
                            src={m.attachment_url}
                            alt="Attachment"
                            className="block max-h-64 w-full cursor-pointer object-cover"
                            onClick={() => window.open(m.attachment_url!, "_blank")}
                          />
                        ) : (
                          <a
                            href={m.attachment_url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className={`flex items-center gap-2.5 p-3 ${self ? "text-secondary-foreground" : ""}`}
                          >
                            <span className={`flex size-8 shrink-0 items-center justify-center rounded-full ${self ? "bg-black/10" : "bg-muted"}`}>
                              <FileIcon className="size-4" />
                            </span>
                            <span className="truncate underline underline-offset-2">Download attachment</span>
                          </a>
                        )
                      )}
                      {m.body && <div className="px-3.5 py-2.5">{m.body}</div>}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {attachedFile && (
            <div className="mt-2 flex items-center gap-2 rounded-lg border border-border bg-muted p-2 text-xs">
              <FileIcon className="size-3.5 shrink-0" />
              <span className="min-w-0 flex-1 truncate">{attachedFile.name}</span>
              <button aria-label="Remove attachment" type="button" onClick={() => setAttachedFile(null)} className="shrink-0 text-muted-foreground hover:text-wrong-fg">
                <X className="size-3.5" />
              </button>
            </div>
          )}
          {sendError && <p className="mt-1 text-xs text-wrong-fg">{sendError}</p>}

          <div className="mt-3 flex items-center gap-2">
            <input ref={fileInputRef} type="file" className="hidden" onChange={handleFilePick} />
            <Button aria-label="Attach file" variant="outlined" size="icon" onClick={() => fileInputRef.current?.click()} type="button">
              <Paperclip className="size-4" />
            </Button>
            <Input
              placeholder="Message the group..."
              className="flex-1"
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && handleSend()}
            />
            <Button size="icon" onClick={handleSend} disabled={sendMessage.isPending || (!draft.trim() && !attachedFile)}>
              {sendMessage.isPending ? <Loader2 className="size-4 animate-spin" /> : <Send className="size-4" />}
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
