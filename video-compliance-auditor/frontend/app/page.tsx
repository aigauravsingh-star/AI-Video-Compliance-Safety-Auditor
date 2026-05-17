"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import Link from "next/link";
import { ClipboardCheck, RefreshCcw } from "lucide-react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { listInspections, rerunInspection } from "@/lib/api";

export default function Home() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const { data = [] } = useQuery({ queryKey: ["inspections"], queryFn: listInspections });
  const rerun = useMutation({
    mutationFn: (id: string) => rerunInspection(id),
    onSuccess: async (inspection) => {
      await queryClient.invalidateQueries({ queryKey: ["inspections"] });
      router.push(`/inspections/${inspection.id}/processing`);
    }
  });

  return (
    <section className="grid gap-6">
      <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
        <div>
          <p className="text-sm font-semibold uppercase tracking-wide text-muted-foreground">Inspection console</p>
          <h1 className="mt-2 text-3xl font-semibold">AI Video Compliance & Safety Auditor</h1>
        </div>
        <Button asChild>
          <Link href="/inspections/new">
            <ClipboardCheck className="h-4 w-4" />
            New inspection
          </Link>
        </Button>
      </div>
      <Card className="p-5">
        <p className="text-sm font-semibold uppercase tracking-wide text-muted-foreground">How It Works</p>
        <div className="mt-3 grid gap-3 md:grid-cols-4">
          <div className="rounded-md border p-4">
            <Badge>1</Badge>
            <p className="mt-2 font-semibold">Ingest video</p>
            <p className="mt-1 text-sm text-muted-foreground">YouTube or upload.</p>
          </div>
          <div className="rounded-md border p-4">
            <Badge>2</Badge>
            <p className="mt-2 font-semibold">Index</p>
            <p className="mt-1 text-sm text-muted-foreground">Scenes + spoken words.</p>
          </div>
          <div className="rounded-md border p-4">
            <Badge>3</Badge>
            <p className="mt-2 font-semibold">Search checklist</p>
            <p className="mt-1 text-sm text-muted-foreground">Find pass/fail candidates.</p>
          </div>
          <div className="rounded-md border p-4">
            <Badge>4</Badge>
            <p className="mt-2 font-semibold">Evidence + report</p>
            <p className="mt-1 text-sm text-muted-foreground">Clips, images, and actions.</p>
          </div>
        </div>
      </Card>
      <Card className="overflow-hidden">
        <table className="w-full min-w-[760px] text-sm">
          <thead className="bg-muted text-left">
            <tr>
              <th className="px-4 py-3">Site</th>
              <th className="px-4 py-3">Industry</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3">Risk</th>
              <th className="px-4 py-3">Created</th>
              <th className="px-4 py-3">Actions</th>
            </tr>
          </thead>
          <tbody>
            {data.map((inspection) => (
              <tr key={inspection.id} className="border-t">
                <td className="px-4 py-3 font-medium">
                  <Link className="hover:underline" href={inspection.status === "completed" ? `/inspections/${inspection.id}` : `/inspections/${inspection.id}/processing`}>
                    {inspection.site_name}
                  </Link>
                </td>
                <td className="px-4 py-3">{inspection.industry_type}</td>
                <td className="px-4 py-3"><Badge>{inspection.progress_step.replace("_", " ")}</Badge></td>
                <td className="px-4 py-3">{inspection.risk_score}/100</td>
                <td className="px-4 py-3">{new Date(inspection.created_at).toLocaleString()}</td>
                <td className="px-4 py-3">
                  <Button
                    variant="outline"
                    size="icon"
                    aria-label="Rerun inspection"
                    onClick={() => rerun.mutate(String(inspection.id))}
                    disabled={rerun.isPending}
                    title="Rerun"
                  >
                    <RefreshCcw className="h-4 w-4" />
                  </Button>
                </td>
              </tr>
            ))}
            {data.length === 0 && (
              <tr>
                <td className="px-4 py-8 text-center text-muted-foreground" colSpan={6}>No inspections yet.</td>
              </tr>
            )}
          </tbody>
        </table>
      </Card>
    </section>
  );
}
