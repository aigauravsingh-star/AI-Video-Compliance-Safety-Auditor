"use client";

import { useMutation } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { ClipboardCheck, UploadCloud } from "lucide-react";
import { useMemo, useState } from "react";
import { createInspection } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { DEFAULT_INDUSTRY, INDUSTRIES, type IndustryKey, type InspectionTypeKey } from "@/lib/industry";

const SAMPLE = {
  youtube_url: "https://www.youtube.com/watch?v=EckqPuzMWhk",
  sop_url: "https://www.osha.gov/laws-regs/regulations/standardnumber/1926/1926.34",
  sop_source: "government",
  country: "United States",
  site_name: "Sample Warehouse",
  industry_type: "Warehouse" as IndustryKey,
  facility_subtype: "General storage",
  inspection_types: ["Fire safety walkthrough", "Aisle / egress", "General housekeeping"] as InspectionTypeKey[]
};

export default function NewInspectionPage() {
  const router = useRouter();
  const [industry, setIndustry] = useState<IndustryKey>(DEFAULT_INDUSTRY);
  const [sourceMode, setSourceMode] = useState<"youtube" | "upload">("youtube");
  const [youtubeUrl, setYoutubeUrl] = useState<string>("");
  const [country, setCountry] = useState<string>("");
  const [sopSource, setSopSource] = useState<string>("government");
  const [sopUrl, setSopUrl] = useState<string>("");
  const [inspectionTypes, setInspectionTypes] = useState<InspectionTypeKey[]>(["Fire safety walkthrough"]);
  const mutation = useMutation({
    mutationFn: createInspection,
    onSuccess: (inspection) => router.push(`/inspections/${inspection.id}/processing`)
  });

  const industryConfig = INDUSTRIES[industry];
  const subtypes = useMemo(() => industryConfig.facilitySubtypes, [industryConfig]);
  const relevantInspectionTypes = useMemo(() => industryConfig.inspectionTypes, [industryConfig]);

  return (
    <div className="mx-auto max-w-3xl">
      <Card className="p-6">
        <h1 className="text-2xl font-semibold">New inspection</h1>
        <p className="mt-2 text-sm text-muted-foreground">Select facility context and video source. Every result requires human verification.</p>
        <form
          className="mt-6 grid gap-5"
          onSubmit={(event) => {
            event.preventDefault();
            const form = event.currentTarget;
            const formData = new FormData(form);
            const youtubeUrl = String(formData.get("youtube_url") ?? "").trim();
            const file = formData.get("video_file");
            if (sourceMode === "youtube" && youtubeUrl) {
              formData.set("youtube_url", youtubeUrl);
              formData.delete("video_file");
            } else {
              formData.delete("youtube_url");
              if (file instanceof File && !file.name) formData.delete("video_file");
            }
            formData.set("inspection_type", inspectionTypes.join(", "));
            formData.set("country", country);
            formData.set("sop_source", sopSource);
            formData.set("sop_url", sopUrl);
            mutation.mutate(formData);
          }}
        >
          <div className="flex flex-col gap-3 rounded-md border bg-card p-4 md:flex-row md:items-center md:justify-between">
            <div className="flex flex-wrap items-center gap-3 text-sm">
              <div className="font-semibold text-muted-foreground">Video source</div>
              <label className="flex items-center gap-2">
                <input type="radio" name="source_mode" checked={sourceMode === "youtube"} onChange={() => setSourceMode("youtube")} />
                <span className="font-medium">YouTube</span>
              </label>
              <label className="flex items-center gap-2">
                <input type="radio" name="source_mode" checked={sourceMode === "upload"} onChange={() => setSourceMode("upload")} />
                <span className="font-medium">Upload</span>
              </label>
              <label className="flex items-center gap-2 opacity-60" title="Coming soon (not in MVP)">
                <input type="radio" name="source_mode" disabled />
                <span className="font-medium">Livestream</span>
              </label>
            </div>
            <Button
              type="button"
              variant="outline"
              onClick={() => {
                setIndustry(SAMPLE.industry_type);
                setSourceMode("youtube");
                setYoutubeUrl(SAMPLE.youtube_url);
                setCountry(SAMPLE.country);
                setSopSource(SAMPLE.sop_source);
                setSopUrl(SAMPLE.sop_url);
                setInspectionTypes(SAMPLE.inspection_types);
                const site = document.querySelector<HTMLInputElement>('input[name="site_name"]');
                if (site) site.value = SAMPLE.site_name;
                const facility = document.querySelector<HTMLSelectElement>('select[name="facility_subtype"]');
                if (facility) facility.value = SAMPLE.facility_subtype;
              }}
            >
              <ClipboardCheck className="h-4 w-4" />
              Load sample
            </Button>
          </div>
          <label className="grid gap-2 text-sm font-medium">
            Site name
            <input name="site_name" required className="h-10 rounded-md border bg-background px-3" placeholder="North Dock Warehouse" />
          </label>
          <div className="grid gap-4 md:grid-cols-2">
            <label className="grid gap-2 text-sm font-medium">
              Industry type
              <select
                name="industry_type"
                className="h-10 rounded-md border bg-background px-3"
                value={industry}
                onChange={(e) => {
                  const next = e.target.value as IndustryKey;
                  setIndustry(next);
                  const allowed = new Set(INDUSTRIES[next].inspectionTypes);
                  setInspectionTypes((current) => {
                    const filtered = current.filter((t) => allowed.has(t));
                    return filtered.length ? filtered : [INDUSTRIES[next].inspectionTypes[0]];
                  });
                }}
              >
                {Object.keys(INDUSTRIES).map((key) => (
                  <option key={key} value={key}>{INDUSTRIES[key as IndustryKey].label}</option>
                ))}
              </select>
            </label>
            <label className="grid gap-2 text-sm font-medium">
              Facility subtype
              <select name="facility_subtype" className="h-10 rounded-md border bg-background px-3">
                {subtypes.map((value) => (
                  <option key={value}>{value}</option>
                ))}
              </select>
            </label>
          </div>
          <fieldset className="grid gap-3 rounded-md border bg-card p-4">
            <legend className="px-1 text-sm font-semibold">Inspection type</legend>
            <input type="hidden" name="inspection_type" value={inspectionTypes.join(", ")} />
            <div className="grid gap-2 md:grid-cols-2">
              {relevantInspectionTypes.map((value) => {
                const checked = inspectionTypes.includes(value);
                return (
                  <label key={value} className="flex items-center gap-2 text-sm">
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => {
                        setInspectionTypes((current) =>
                          checked ? current.filter((t) => t !== value) : [...current, value]
                        );
                      }}
                    />
                    <span className="font-medium">{value}</span>
                  </label>
                );
              })}
            </div>
            <p className="text-xs text-muted-foreground">Select all that apply. Results still require human verification.</p>
          </fieldset>
          <div className="grid gap-4 md:grid-cols-2">
            <label className="grid gap-2 text-sm font-medium">
              Country
              <input name="country" className="h-10 rounded-md border bg-background px-3" placeholder="India" value={country} onChange={(e) => setCountry(e.target.value)} />
            </label>
            <label className="grid gap-2 text-sm font-medium">
              SOP source
              <select name="sop_source" className="h-10 rounded-md border bg-background px-3" value={sopSource} onChange={(e) => setSopSource(e.target.value)}>
                <option value="government">Government / regulation</option>
                <option value="internal">Company SOP</option>
                <option value="mixed">Mixed</option>
              </select>
            </label>
          </div>
          <label className="grid gap-2 text-sm font-medium">
            SOP / Standard reference URL (evidence)
            <input name="sop_url" type="url" className="h-10 rounded-md border bg-background px-3" placeholder="https://.../standard.pdf" value={sopUrl} onChange={(e) => setSopUrl(e.target.value)} />
          </label>
          {sourceMode === "youtube" ? (
            <label className="grid gap-2 text-sm font-medium">
              YouTube URL
              <input name="youtube_url" type="url" className="h-10 rounded-md border bg-background px-3" placeholder="https://youtube.com/watch?v=..." value={youtubeUrl} onChange={(e) => setYoutubeUrl(e.target.value)} />
            </label>
          ) : (
            <label className="grid gap-2 text-sm font-medium">
              Video upload
              <input name="video_file" type="file" accept="video/*" className="rounded-md border bg-background p-3" />
            </label>
          )}
          {mutation.error && <p className="rounded-md border border-red-300 bg-red-50 p-3 text-sm text-red-700">{String(mutation.error)}</p>}
          <Button type="submit" disabled={mutation.isPending}>
            <UploadCloud className="h-4 w-4" />
            {mutation.isPending ? "Creating..." : "Start inspection"}
          </Button>
        </form>
      </Card>
    </div>
  );
}
