"use client";

import { useQuery } from "@tanstack/react-query";
import { useParams } from "next/navigation";
import { Printer } from "lucide-react";
import { getInspection, API_BASE_URL } from "@/lib/api";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { formatTime } from "@/lib/utils";

export default function ReportPage() {
  const params = useParams<{ id: string }>();
  const { data } = useQuery({ queryKey: ["inspection", params.id], queryFn: () => getInspection(params.id) });

  if (!data) return <p>Loading report...</p>;
  const results = data.checklist_results ?? [];
  const failuresBySeverity = results.filter((result) => result.status === "fail").reduce<Record<string, typeof results>>((acc, result) => {
    acc[result.severity] = [...(acc[result.severity] ?? []), result];
    return acc;
  }, {});

  return (
    <article className="grid gap-6">
      <div className="no-print flex justify-end gap-2">
        <Button variant="outline" onClick={() => window.print()}>
          <Printer className="h-4 w-4" />
          Print
        </Button>
        <Button asChild>
          <a href={`${API_BASE_URL}/api/reports/${data.id}?format=pdf`}>PDF</a>
        </Button>
      </div>
      <Card className="p-6">
        <h1 className="text-3xl font-semibold">AI Video Compliance & Safety Auditor</h1>
        <p className="mt-2 text-muted-foreground">{data.site_name} | {data.industry_type} | {data.inspection_type}</p>
        <div className="mt-4 rounded-md border border-amber-300 bg-amber-50 p-3 font-semibold text-amber-900 dark:bg-amber-950 dark:text-amber-100">
          {data.disclaimer}
        </div>
      </Card>
      <Card className="p-6">
        <h2 className="text-xl font-semibold">Summary</h2>
        <p className="mt-2 text-muted-foreground">Risk score: <strong>{data.risk_score}/100</strong>. Results are derived from VideoDB scene indexing/search and require human verification.</p>
      </Card>
      {Object.entries(failuresBySeverity).map(([severity, findings]) => (
        <Card key={severity} className="p-6">
          <div className="flex items-center gap-3">
            <Badge severity={severity}>{severity}</Badge>
            <h2 className="text-xl font-semibold">{findings.length} failures</h2>
          </div>
          <div className="mt-4 grid gap-4">
            {findings.map((finding) => (
              <div key={finding.id} className="rounded-md border p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="font-semibold">{finding.title}</h3>
                  <span className="font-mono text-sm">{typeof finding.timestamp_seconds === "number" ? formatTime(finding.timestamp_seconds) : "—"}</span>
                </div>
                <p className="mt-2 text-sm text-muted-foreground">{finding.evidence_description}</p>
                <p className="mt-3 text-sm"><strong>Corrective action:</strong> {finding.recommended_fix}</p>
              </div>
            ))}
          </div>
        </Card>
      ))}
      <Card className="p-6">
        <h2 className="text-xl font-semibold">All Checklist Items</h2>
        <div className="mt-4 grid gap-3">
          {results.map((result) => (
            <div key={result.id} className="rounded-md border p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Badge severity={result.status === "fail" ? "critical" : result.status === "pass" ? "low" : "medium"}>{result.status}</Badge>
                  <h3 className="font-semibold">{result.title}</h3>
                </div>
                <span className="font-mono text-sm">{typeof result.timestamp_seconds === "number" ? formatTime(result.timestamp_seconds) : "—"}</span>
              </div>
              {result.evidence_thumbnail_url && (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  alt="Evidence frame"
                  src={result.evidence_thumbnail_url}
                  className="mt-3 aspect-video w-full rounded-md border bg-black object-cover"
                />
              )}
              <p className="mt-2 text-sm text-muted-foreground">{result.evidence_description}</p>
              <p className="mt-3 text-sm"><strong>Recommendation:</strong> {result.recommended_fix}</p>
              {result.evidence_clip_url && (
                <p className="mt-2 text-sm">
                  <a className="underline" href={result.evidence_clip_url} target="_blank" rel="noreferrer">Open evidence clip</a>
                </p>
              )}
            </div>
          ))}
          {results.length === 0 && <p className="text-sm text-muted-foreground">No checklist results were recorded.</p>}
        </div>
      </Card>
    </article>
  );
}
