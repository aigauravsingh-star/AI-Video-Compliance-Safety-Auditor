import type { Inspection } from "@/types/inspection";

export const API_BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL ?? "http://localhost:8000";

export type SystemStatus = {
  environment: string;
  video_provider: "mock" | "videodb";
  analysis_mode: "videodb_only" | "openai_verified";
  analysis_provider: "videodb" | "openai";
  ai_provider: "optional_openai" | "openai";
  using_real_videodb: boolean;
  using_real_openai: boolean;
  has_videodb_api_key: boolean;
  has_openai_api_key: boolean;
  disclaimer: string;
};

export async function createInspection(formData: FormData): Promise<Inspection> {
  const response = await fetch(`${API_BASE_URL}/api/inspections`, {
    method: "POST",
    body: formData
  });
  if (!response.ok) throw new Error(await response.text());
  return response.json();
}

export async function listInspections(): Promise<Inspection[]> {
  const response = await fetch(`${API_BASE_URL}/api/inspections`, { cache: "no-store" });
  if (!response.ok) throw new Error(await response.text());
  return response.json();
}

export async function getSystemStatus(): Promise<SystemStatus> {
  const response = await fetch(`${API_BASE_URL}/api/system/status`, { cache: "no-store" });
  if (!response.ok) throw new Error(await response.text());
  return response.json();
}

export async function getInspection(id: string): Promise<Inspection> {
  const response = await fetch(`${API_BASE_URL}/api/inspections/${id}`, { cache: "no-store" });
  if (!response.ok) throw new Error(await response.text());
  return response.json();
}

export async function rerunInspection(id: string): Promise<Inspection> {
  const response = await fetch(`${API_BASE_URL}/api/inspections/${id}/rerun`, { method: "POST" });
  if (!response.ok) throw new Error(await response.text());
  return response.json();
}
