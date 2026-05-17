"use client";

import { useMutation } from "@tanstack/react-query";
import { ExternalLink, MessagesSquare, SendHorizonal } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { API_BASE_URL } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";

type QAMoment = {
  timestamp_seconds: number;
  confidence?: number | null;
  text?: string | null;
  clip_url?: string | null;
  thumbnail_url?: string | null;
};

type QAResponse = {
  answer: string;
  moments: QAMoment[];
  needs_human_review: boolean;
};

type ChatMessage =
  | { role: "assistant"; text: string; moments?: QAMoment[] }
  | { role: "user"; text: string };

function formatTs(seconds: number) {
  const m = Math.floor(seconds / 60);
  const s = Math.floor(seconds % 60);
  return `${m}:${s.toString().padStart(2, "0")}`;
}

export function VideoQA({ inspectionId, variant = "card" }: { inspectionId: number; variant?: "card" | "panel" }) {
  const [draft, setDraft] = useState("");
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      role: "assistant",
      text: "Ask questions about this video. I’ll retrieve relevant moments and show evidence clips for human review."
    }
  ]);
  const bottomRef = useRef<HTMLDivElement | null>(null);

  const mutation = useMutation({
    mutationFn: async (question: string) => {
      const response = await fetch(`${API_BASE_URL}/api/inspections/${inspectionId}/qa`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ question })
      });
      if (!response.ok) throw new Error(await response.text());
      return (await response.json()) as QAResponse;
    },
    onSuccess: (data) => {
      setMessages((current) => [...current, { role: "assistant", text: data.answer, moments: data.moments }]);
    }
  });

  const canSend = useMemo(() => draft.trim().length >= 3 && !mutation.isPending, [draft, mutation.isPending]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages.length, mutation.isPending]);

  function send() {
    const q = draft.trim();
    if (q.length < 3) return;
    setDraft("");
    setMessages((current) => [...current, { role: "user", text: q }]);
    mutation.mutate(q);
  }

  const Wrapper = variant === "card" ? Card : ("div" as const);
  const wrapperClass = variant === "card" ? "p-6" : "flex h-full flex-col";
  const chatHeightClass = variant === "card" ? "h-[360px]" : "h-[calc(100vh-210px)]";

  return (
    <Wrapper className={wrapperClass}>
      <div className="flex items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-semibold">Ask This Video</h2>
          <p className="mt-1 text-sm text-muted-foreground">VideoDB retrieves relevant moments. Evidence is attached to the assistant responses.</p>
        </div>
        <MessagesSquare className="h-5 w-5 text-primary" />
      </div>

      <div className={`mt-4 ${chatHeightClass} overflow-auto rounded-md border bg-background p-4`}>
        <div className="grid gap-3">
          {messages.map((msg, idx) => (
            <div key={idx} className={`max-w-[92%] ${msg.role === "user" ? "ml-auto" : ""}`}>
              <div
                className={`rounded-md border px-3 py-2 text-sm ${
                  msg.role === "user" ? "bg-primary text-primary-foreground" : "bg-card"
                }`}
              >
                {msg.text}
              </div>
              {"moments" in msg && msg.moments && msg.moments.length > 0 && (
                <div className="mt-2 grid gap-3 md:grid-cols-2">
                  {msg.moments.map((moment, i) => (
                    <div key={i} className="rounded-md border bg-card p-3">
                      {moment.thumbnail_url && (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          alt="Evidence frame"
                          src={moment.thumbnail_url}
                          className="aspect-video w-full rounded-md border bg-black object-cover"
                        />
                      )}
                      <p className="mt-2 text-xs text-muted-foreground line-clamp-3">{moment.text ?? "Relevant moment"}</p>
                      <div className="mt-2 flex items-center justify-between gap-2 text-xs">
                        <span className="font-mono">{formatTs(moment.timestamp_seconds)}</span>
                        {moment.clip_url && (
                          <Button variant="outline" asChild>
                            <a href={moment.clip_url} target="_blank" rel="noreferrer">
                              <ExternalLink className="h-4 w-4" />
                              Clip
                            </a>
                          </Button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          ))}
          {mutation.isPending && (
            <div className="max-w-[92%]">
              <div className="rounded-md border bg-card px-3 py-2 text-sm text-muted-foreground">Searching the video…</div>
            </div>
          )}
          {mutation.error && (
            <div className="max-w-[92%]">
              <div className="rounded-md border border-red-300 bg-red-50 px-3 py-2 text-sm text-red-700">
                {String(mutation.error)}
              </div>
            </div>
          )}
          <div ref={bottomRef} />
        </div>
      </div>

      <div className="mt-4 flex gap-2">
        <input
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          className="h-10 w-full rounded-md border bg-background px-3"
          placeholder='Example: "Show me blocked aisles"'
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.preventDefault();
              send();
            }
          }}
        />
        <Button onClick={send} disabled={!canSend} aria-label="Send">
          <SendHorizonal className="h-4 w-4" />
          Send
        </Button>
      </div>
    </Wrapper>
  );
}
