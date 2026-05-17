import type { Finding, Severity } from "@/types/inspection";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

const severities: Severity[] = ["critical", "high", "medium", "low"];

export function RiskSummary({ riskScore, findings }: { riskScore: number; findings: Finding[] }) {
  const counts = severities.map((severity) => [severity, findings.filter((finding) => finding.severity === severity).length] as const);
  return (
    <div className="grid gap-4 md:grid-cols-6">
      <Card className="p-5 md:col-span-2">
        <p className="text-sm text-muted-foreground">Overall risk score</p>
        <div className="mt-2 flex items-end gap-2">
          <span className="text-5xl font-semibold">{riskScore}</span>
          <span className="pb-2 text-muted-foreground">/100</span>
        </div>
      </Card>
      {counts.map(([severity, count]) => (
        <Card key={severity} className="p-5">
          <Badge severity={severity}>{severity}</Badge>
          <p className="mt-4 text-3xl font-semibold">{count}</p>
          <p className="text-sm text-muted-foreground">findings</p>
        </Card>
      ))}
    </div>
  );
}
