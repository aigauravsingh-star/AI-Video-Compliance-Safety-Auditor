"use client";

import { ExternalLink, Eye, X } from "lucide-react";
import { useState } from "react";
import type { Finding } from "@/types/inspection";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { formatTime } from "@/lib/utils";

export function FindingTable({ findings }: { findings: Finding[] }) {
  const [activeFinding, setActiveFinding] = useState<Finding | null>(null);
  const activeClip = activeFinding?.evidence_clips[0];

  return (
    <>
      <div className="overflow-hidden rounded-lg border bg-card">
        <table className="w-full min-w-[920px] text-sm">
          <thead className="bg-muted text-left">
            <tr>
              <th className="px-4 py-3">Severity</th>
              <th className="px-4 py-3">Finding</th>
              <th className="px-4 py-3">Timestamp</th>
              <th className="px-4 py-3">Confidence</th>
              <th className="px-4 py-3">Recommendation</th>
              <th className="px-4 py-3">Evidence</th>
            </tr>
          </thead>
          <tbody>
            {findings.map((finding) => (
              <tr
                key={finding.id}
                className={`border-t ${finding.evidence_clips[0] ? "cursor-pointer hover:bg-muted/50" : ""}`}
                onClick={() => {
                  if (finding.evidence_clips[0]) setActiveFinding(finding);
                }}
              >
                <td className="px-4 py-3"><Badge severity={finding.severity}>{finding.severity}</Badge></td>
                <td className="px-4 py-3">
                  <div className="font-medium">{finding.title}</div>
                  <div className="mt-1 text-muted-foreground line-clamp-2">{finding.evidence_description}</div>
                </td>
                <td className="px-4 py-3 font-mono">{formatTime(finding.timestamp_seconds)}</td>
                <td className="px-4 py-3">{Math.round(finding.confidence * 100)}%</td>
                <td className="px-4 py-3">{finding.recommended_fix}</td>
                <td className="px-4 py-3">
                  {finding.evidence_clips[0] && (
                    <Button variant="outline" onClick={(e) => { e.stopPropagation(); setActiveFinding(finding); }}>
                      <Eye className="h-4 w-4" />
                      Preview
                    </Button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {activeFinding && activeClip && (
        <div className="fixed inset-0 z-50 grid place-items-center bg-black/60 p-4" role="dialog" aria-modal="true">
          <div className="w-full max-w-3xl rounded-lg border bg-card shadow-xl">
            <div className="flex items-start justify-between gap-4 border-b p-4">
              <div>
                <Badge severity={activeFinding.severity}>{activeFinding.severity}</Badge>
                <h2 className="mt-2 text-lg font-semibold">{activeFinding.title}</h2>
                <p className="text-sm text-muted-foreground">
                  {formatTime(activeClip.start_seconds)} to {formatTime(activeClip.end_seconds)}
                </p>
              </div>
              <Button variant="ghost" size="icon" aria-label="Close preview" onClick={() => setActiveFinding(null)}>
                <X className="h-4 w-4" />
              </Button>
            </div>
            <div className="p-4">
              {activeClip.thumbnail_url && (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  alt="Evidence frame"
                  src={activeClip.thumbnail_url}
                  className="mb-3 aspect-video w-full rounded-md border bg-black object-cover"
                />
              )}
              {activeClip.clip_url.includes("example.com") ? (
                <div className="grid aspect-video place-items-center rounded-md border bg-muted text-sm text-muted-foreground">
                  Mock evidence clip preview
                </div>
              ) : (
                <video className="aspect-video w-full rounded-md border bg-black" controls src={activeClip.clip_url} />
              )}
              <p className="mt-4 text-sm">{activeFinding.evidence_description}</p>
              <div className="mt-4 flex justify-end">
                <Button variant="outline" asChild>
                  <a href={activeClip.clip_url} target="_blank" rel="noreferrer">
                    <ExternalLink className="h-4 w-4" />
                    Open clip
                  </a>
                </Button>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
