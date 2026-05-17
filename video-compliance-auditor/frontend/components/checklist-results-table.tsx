"use client";

import { ExternalLink, Eye, FileText, X } from "lucide-react";
import { useState } from "react";
import type { ChecklistResult } from "@/types/inspection";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { formatTime } from "@/lib/utils";

function statusTone(status: string) {
  if (status === "fail") return "critical";
  if (status === "pass") return "low";
  return undefined;
}

export function ChecklistResultsTable({ results, sopUrl }: { results: ChecklistResult[]; sopUrl?: string | null }) {
  const [active, setActive] = useState<ChecklistResult | null>(null);
  return (
    <>
      <p className="text-sm text-muted-foreground">
        Empty timestamp or confidence usually means VideoDB returned no strong candidate scenes for that checklist item (status: <strong>unknown</strong>).
      </p>
      <div className="overflow-hidden rounded-lg border bg-card">
        <table className="w-full min-w-[920px] text-sm">
          <thead className="bg-muted text-left">
            <tr>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3">Checklist item</th>
              <th className="px-4 py-3">Timestamp</th>
              <th className="px-4 py-3">Confidence</th>
              <th className="px-4 py-3">SOP</th>
              <th className="px-4 py-3">Evidence</th>
            </tr>
          </thead>
          <tbody>
            {results.map((result) => (
              <tr
                key={result.id}
                className={`border-t ${result.evidence_clip_url || result.evidence_thumbnail_url ? "cursor-pointer hover:bg-muted/50" : ""}`}
                onClick={() => {
                  if (result.evidence_clip_url || result.evidence_thumbnail_url) setActive(result);
                }}
              >
                <td className="px-4 py-3">
                  <Badge severity={statusTone(result.status)}>{result.status}</Badge>
                </td>
                <td className="px-4 py-3">
                  <div className="font-medium">{result.title}</div>
                  <div className="mt-1 text-muted-foreground line-clamp-2">{result.evidence_description}</div>
                </td>
                <td className="px-4 py-3 font-mono">
                  {typeof result.timestamp_seconds === "number" ? formatTime(result.timestamp_seconds) : "—"}
                </td>
                <td className="px-4 py-3">{result.confidence > 0 ? `${Math.round(result.confidence * 100)}%` : "—"}</td>
                <td className="px-4 py-3">
                  {sopUrl ? (
                    <Button variant="outline" asChild>
                      <a href={sopUrl} target="_blank" rel="noreferrer">
                        <FileText className="h-4 w-4" />
                        SOP
                      </a>
                    </Button>
                  ) : (
                    <span className="text-muted-foreground">—</span>
                  )}
                </td>
                <td className="px-4 py-3">
                  {result.evidence_clip_url || result.evidence_thumbnail_url ? (
                    <Button variant="outline" onClick={(e) => { e.stopPropagation(); setActive(result); }}>
                      <Eye className="h-4 w-4" />
                      Preview
                    </Button>
                  ) : (
                    <span className="text-muted-foreground">—</span>
                  )}
                </td>
              </tr>
            ))}
            {results.length === 0 && (
              <tr>
                <td className="px-4 py-8 text-center text-muted-foreground" colSpan={6}>No checklist results.</td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
      {active && (
        <div className="fixed inset-0 z-50 grid place-items-center bg-black/60 p-4" role="dialog" aria-modal="true">
          <div className="w-full max-w-3xl rounded-lg border bg-card shadow-xl">
            <div className="flex items-start justify-between gap-4 border-b p-4">
              <div>
                <Badge severity={statusTone(active.status)}>{active.status}</Badge>
                <h2 className="mt-2 text-lg font-semibold">{active.title}</h2>
                <p className="text-sm text-muted-foreground">
                  {typeof active.timestamp_seconds === "number" ? formatTime(active.timestamp_seconds) : "No timestamp"}
                </p>
              </div>
              <Button variant="ghost" size="icon" aria-label="Close preview" onClick={() => setActive(null)}>
                <X className="h-4 w-4" />
              </Button>
            </div>
            <div className="p-4">
              {active.evidence_thumbnail_url && (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  alt="Evidence frame"
                  src={active.evidence_thumbnail_url}
                  className="mb-3 aspect-video w-full rounded-md border bg-black object-cover"
                />
              )}
              {active.evidence_clip_url ? (
                <video className="aspect-video w-full rounded-md border bg-black" controls src={active.evidence_clip_url} />
              ) : !active.evidence_thumbnail_url ? (
                <div className="grid aspect-video place-items-center rounded-md border bg-muted text-sm text-muted-foreground">
                  No evidence media available
                </div>
              ) : null}
              <p className="mt-4 text-sm">{active.description}</p>
              <p className="mt-2 text-sm"><strong>Recommendation:</strong> {active.recommended_fix}</p>
              <div className="mt-4 flex justify-end gap-2">
                {active.evidence_clip_url && (
                  <Button variant="outline" asChild>
                    <a href={active.evidence_clip_url} target="_blank" rel="noreferrer">
                      <ExternalLink className="h-4 w-4" />
                      Open clip
                    </a>
                  </Button>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
