import { useEffect, useRef, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { supabase } from "@/integrations/supabase/client";
import { useT } from "@/lib/i18n";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Sparkle, Send, Loader2, MessageCircle, X } from "lucide-react";
import { coachReply, ensureConversation } from "@/lib/coach.functions";
import { toast } from "sonner";

type Msg = { id: string; role: "user" | "assistant" | "system"; content: string; created_at: string };

export function ChatWindow() {
  const { t, locale } = useT();
  const callCoach = useServerFn(coachReply);
  const ensure = useServerFn(ensureConversation);

  const [convoId, setConvoId] = useState<string | null>(null);
  const [messages, setMessages] = useState<Msg[]>([]);
  const [input, setInput] = useState("");
  const [sending, setSending] = useState(false);
  const [open, setOpen] = useState(false);
  const [unread, setUnread] = useState(0);
  const scrollRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    let active = true;
    const init = async () => {
      try {
        const { id } = await ensure({ data: undefined });
        if (!active) return;
        setConvoId(id);
        const { data } = await supabase
          .from("messages")
          .select("id,role,content,created_at")
          .eq("conversation_id", id)
          .order("created_at", { ascending: true });
        if (!active) return;
        setMessages((data ?? []) as Msg[]);
      } catch (e) {
        toast.error(e instanceof Error ? e.message : "Init failed");
      }
    };
    init();
    const onRefresh = () => { init(); setUnread((u) => (open ? u : u + 1)); };
    window.addEventListener("coach:refresh", onRefresh);
    return () => {
      active = false;
      window.removeEventListener("coach:refresh", onRefresh);
    };
  }, [ensure, open]);

  useEffect(() => { if (open) setUnread(0); }, [open]);

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: "smooth" });
  }, [messages, sending]);

  useEffect(() => {
    textareaRef.current?.focus();
  }, [sending]);

  const send = async () => {
    const text = input.trim();
    if (!text || !convoId || sending) return;
    setInput("");
    setSending(true);
    const optimistic: Msg = {
      id: `tmp-${Date.now()}`,
      role: "user",
      content: text,
      created_at: new Date().toISOString(),
    };
    setMessages((m) => [...m, optimistic]);
    try {
      const { reply } = await callCoach({ data: { conversationId: convoId, message: text, locale } });
      setMessages((m) => [
        ...m,
        { id: `a-${Date.now()}`, role: "assistant", content: reply, created_at: new Date().toISOString() },
      ]);
    } catch (e) {
      const msg = e instanceof Error ? e.message : "Error";
      toast.error(
        msg === "RATE_LIMIT"
          ? locale === "hu" ? "Sokat kérdezünk — várj egy percet." : "Slow down — try again in a moment."
          : msg === "CREDITS"
            ? locale === "hu" ? "Elfogytak az AI kreditek a projektben." : "AI credits exhausted in this project."
            : msg
      );
      setMessages((m) => m.filter((x) => x.id !== optimistic.id));
    } finally {
      setSending(false);
    }
  };

  const intro = t("coachIntro");

  return (
    <>
      {/* Floating launcher button — WhatsApp style */}
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-label={t("coachTitle")}
        className="fixed bottom-5 right-5 z-50 grid h-14 w-14 place-items-center rounded-full bg-primary text-primary-foreground shadow-lg shadow-primary/30 ring-1 ring-primary/40 transition-transform hover:scale-105 active:scale-95 sm:bottom-6 sm:right-6"
      >
        {open ? <X className="h-6 w-6" /> : <MessageCircle className="h-6 w-6" />}
        {!open && unread > 0 ? (
          <span className="absolute -top-1 -right-1 grid h-5 min-w-5 place-items-center rounded-full bg-destructive px-1 text-[11px] font-bold text-destructive-foreground ring-2 ring-background">
            {unread}
          </span>
        ) : null}
      </button>

      {/* Floating chat panel */}
      {open ? (
        <Card
          className="fixed bottom-24 right-3 z-50 flex h-[min(560px,calc(100dvh-7rem))] w-[min(360px,calc(100vw-1.5rem))] flex-col overflow-hidden p-0 shadow-2xl shadow-primary/20 ring-1 ring-border sm:right-6 sm:bottom-24"
        >
          <div className="flex items-center gap-3 border-b border-border/60 bg-primary px-4 py-3 text-primary-foreground">
            <div className="grid h-9 w-9 place-items-center rounded-full bg-primary-foreground/15 ring-1 ring-primary-foreground/25">
              <Sparkle className="h-4 w-4" />
            </div>
            <div className="min-w-0 flex-1">
              <div className="truncate text-sm font-semibold">{t("coachTitle")}</div>
              <div className="truncate text-xs text-primary-foreground/80">{t("coachDesc")}</div>
            </div>
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="rounded-full p-1.5 text-primary-foreground/90 hover:bg-primary-foreground/10"
              aria-label="Close"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <div ref={scrollRef} className="flex-1 overflow-y-auto bg-background/60 px-3 py-3">
            <div className="flex flex-col gap-2.5">
              {messages.length === 0 ? <CoachBubble text={intro} /> : null}
              {messages.map((m) =>
                m.role === "user" ? (
                  <UserBubble key={m.id} text={m.content} />
                ) : (
                  <CoachBubble key={m.id} text={m.content} />
                ),
              )}
              {sending ? (
                <div className="flex items-center gap-2 pl-9 text-xs text-muted-foreground">
                  <Loader2 className="h-3 w-3 animate-spin" />
                  {t("typing")}
                </div>
              ) : null}
            </div>
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              send();
            }}
            className="border-t border-border/60 bg-card p-2"
          >
            <div className="flex items-end gap-2">
              <Textarea
                ref={textareaRef}
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && !e.shiftKey) {
                    e.preventDefault();
                    send();
                  }
                }}
                rows={1}
                placeholder={t("chatPh")}
                className="min-h-[40px] resize-none text-sm"
                disabled={sending || !convoId}
              />
              <Button type="submit" size="icon" disabled={sending || !input.trim() || !convoId} aria-label={t("send")}>
                <Send className="h-4 w-4" />
              </Button>
            </div>
          </form>
        </Card>
      ) : null}
    </>
  );
}

function UserBubble({ text }: { text: string }) {
  return (
    <div className="flex justify-end">
      <div className="max-w-[85%] whitespace-pre-wrap rounded-2xl rounded-br-sm bg-chat-user px-3.5 py-2 text-sm text-chat-user-foreground shadow-sm">
        {text}
      </div>
    </div>
  );
}

function CoachBubble({ text }: { text: string }) {
  return (
    <div className="flex items-start gap-2">
      <div className="mt-0.5 grid h-7 w-7 shrink-0 place-items-center rounded-full bg-accent text-accent-foreground">
        <Sparkle className="h-3.5 w-3.5" />
      </div>
      <div className="max-w-[85%] whitespace-pre-wrap rounded-2xl rounded-tl-sm bg-coach px-3.5 py-2 text-sm text-coach-foreground">
        {text}
      </div>
    </div>
  );
}
