"use client";

import { useRouter } from "next/navigation";
import { usePublicComplaintBroadcast } from "@/hooks/useComplaintRealtime";

export function PublicComplaintRealtimeRefresh() {
  const router = useRouter();
  usePublicComplaintBroadcast(() => router.refresh());

  return null;
}
