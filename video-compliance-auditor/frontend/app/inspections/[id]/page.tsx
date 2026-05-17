"use client";

import Link from "next/link";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useParams } from "next/navigation";
import { FileText, RefreshCcw } from "lucide-react";
import { MessagesSquare, X } from "lucide-react";
import { getInspection, rerunInspection } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { FindingTable } from "@/components/finding-table";
import { RiskSummary } from "@/components/risk-summary";
import { ChecklistResultsTable } from "@/components/checklist-results-table";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { VideoQA } from "@/components/video-qa";
import { useState } from "react";

export default function InspectionDashboardPage() {
  const params = useParams<{ id: string }>();
  const queryClient = useQueryClient();
  const { data, isLoading } = useQuery({ queryKey: ["inspection", params.id], queryFn: () => getInspection(params.id) });
  const rerun = useMutation({
    mutationFn: () => rerunInspection(params.id),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["inspection", params.id] });
    }
  });
  const [copilotOpen, setCopilotOpen] = useState(false);

  if (isLoading || !data) return <p>Loading inspection...</p>;

  const results = data.checklist_results ?? [];
  const failed = results.filter((result) => result.status === "fail");
  const passedCount = results.filter((r) => r.status === "pass").length;
  const failedCount = failed.length;
  const unknownCount = results.filter((r) => r.status === "unknown").length;
  return (
    <div className="grid gap-6">
      <div className="flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
        <div>
          <p className="text-sm font-semibold uppercase tracking-wide text-muted-foreground">Findings dashboard</p>
          <h1 className="text-3xl font-semibold">{data.site_name}</h1>
          <p className="mt-1 text-muted-foreground">{data.disclaimer}</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button asChild>
            <Link href={`/reports/${data.id}`}>
              <FileText className="h-4 w-4" />
              Report
            </Link>
          </Button>
          <Button variant="outline" onClick={() => setCopilotOpen(true)}>
            <MessagesSquare className="h-4 w-4" />
            Video Query
          </Button>
          <Button variant="outline" onClick={() => rerun.mutate()} disabled={rerun.isPending}>
            <RefreshCcw className="h-4 w-4" />
            Rerun
          </Button>
        </div>
      </div>
      <RiskSummary riskScore={data.risk_score} findings={data.findings} />
      <div className="grid gap-4 md:grid-cols-3">
        <Card className="p-5">
          <Badge severity="low">passed</Badge>
          <p className="mt-4 text-3xl font-semibold">{passedCount}</p>
          <p className="text-sm text-muted-foreground">checklist items</p>
        </Card>
        <Card className="p-5">
          <Badge severity="critical">failed</Badge>
          <p className="mt-4 text-3xl font-semibold">{failedCount}</p>
          <p className="text-sm text-muted-foreground">checklist items</p>
        </Card>
        <Card className="p-5">
          <Badge severity="medium">unknown</Badge>
          <p className="mt-4 text-3xl font-semibold">{unknownCount}</p>
          <p className="text-sm text-muted-foreground">needs review</p>
        </Card>
      </div>
      {failed.length > 0 && (
        <Card className="p-6">
          <div className="flex items-center justify-between gap-3">
            <h2 className="text-xl font-semibold">Corrective Actions</h2>
            <Badge severity="critical">{failed.length} failed</Badge>
          </div>
          <div className="mt-4 grid gap-3">
            {failed.map((item) => (
              <div key={item.id} className="rounded-md border p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="font-semibold">{item.title}</div>
                  <Badge severity={item.severity}>{item.severity}</Badge>
                </div>
                <p className="mt-2 text-sm text-muted-foreground">{item.recommended_fix}</p>
                <p className="mt-2 text-sm"><strong>Next step:</strong> Fix the condition, then re-run the inspection for verification.</p>
              </div>
            ))}
          </div>
        </Card>
      )}
      <ChecklistResultsTable results={results} sopUrl={data.sop_url ?? null} />
      <FindingTable findings={data.findings} />

      {copilotOpen && (
        <div className="fixed inset-0 z-50">
          <div className="absolute inset-0 bg-black/50" onClick={() => setCopilotOpen(false)} />
          <div className="absolute right-0 top-0 h-full w-full max-w-xl border-l bg-card p-4 shadow-xl">
            <div className="flex items-center justify-between gap-2">
              <div className="text-sm font-semibold text-muted-foreground">Video Query</div>
              <Button variant="outline" size="icon" aria-label="Close copilot" onClick={() => setCopilotOpen(false)}>
                <X className="h-4 w-4" />
              </Button>
            </div>
            <div className="mt-4 h-[calc(100vh-90px)]">
              <VideoQA inspectionId={data.id} variant="panel" />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
