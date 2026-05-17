"use client";

import { useQuery } from "@tanstack/react-query";
import { useParams, useRouter } from "next/navigation";
import { useEffect } from "react";
import { CheckCircle2, CircleDashed, Loader2, XCircle } from "lucide-react";
import { getInspection } from "@/lib/api";
import { Card } from "@/components/ui/card";

const steps = ["uploading", "indexing", "analyzing", "generating_report", "completed"];

export default function ProcessingPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const { data } = useQuery({
    queryKey: ["inspection", params.id],
    queryFn: () => getInspection(params.id),
    refetchInterval: (query) => (query.state.data?.status === "completed" || query.state.data?.status === "failed" ? false : 2000)
  });

  useEffect(() => {
    if (data?.status === "completed") {
      router.push(`/inspections/${params.id}`);
    }
  }, [data?.status, params.id, router]);

  return (
    <div className="mx-auto max-w-3xl">
      <Card className="p-6">
        <h1 className="text-2xl font-semibold">Processing inspection</h1>
        <p className="mt-2 text-muted-foreground">VideoDB scene search selects candidate moments before AI verification.</p>
        <div className="mt-6 grid gap-3">
          {steps.map((step) => {
            const done = steps.indexOf(data?.progress_step ?? "uploading") > steps.indexOf(step) || data?.progress_step === "completed";
            const active = data?.progress_step === step;
            return (
              <div key={step} className="flex items-center gap-3 rounded-md border p-4">
                {done ? <CheckCircle2 className="h-5 w-5 text-green-600" /> : active ? <Loader2 className="h-5 w-5 animate-spin text-primary" /> : <CircleDashed className="h-5 w-5 text-muted-foreground" />}
                <span className="font-medium capitalize">{step.replace("_", " ")}</span>
              </div>
            );
          })}
        </div>
        {data?.status === "failed" && (
          <div className="mt-5 flex gap-2 rounded-md border border-red-300 bg-red-50 p-4 text-red-800">
            <XCircle className="h-5 w-5" />
            {data.error_message}
          </div>
        )}
      </Card>
    </div>
  );
}
