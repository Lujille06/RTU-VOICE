"use client";

import { useRef, useState, type ReactNode } from "react";
import { getComplaintDetailsDepartment } from "@/actions/departmentActions";
import { ComplaintDetailsDialog, ComplaintUpdatesDialog } from "@/components/ComplaintDetailsDialog";
import { ComplaintLoadingDialog } from "@/components/ComplaintLoadingDialog";
import type { DepartmentComplaintDetails } from "@/features/department/departmentTypes";
import type { TrackedComplaint } from "@/features/student/studentTypes";
import { useComplaintRealtime } from "@/hooks/useComplaintRealtime";
import { useToast } from "../Toast";

type Open = { kind: "details" | "updates"; details: DepartmentComplaintDetails } | null;

/** Department pop-ups: complaint details and the updates this department wrote. */
export function useDepartmentModals() {
  const toast = useToast();
  const [open, setOpen] = useState<Open>(null);
  const [loading, setLoading] = useState<{ trackingId: string; kind: "details" | "updates" } | null>(null);
  const requestId = useRef(0);
  const detailRefreshId = useRef(0);

  useComplaintRealtime(
    () => {
      if (!open) return;
      const trackingId = open.details.tracking_id;
      const kind = open.kind;
      const currentRequest = ++detailRefreshId.current;
      void getComplaintDetailsDepartment(trackingId).then((res) => {
        if (currentRequest !== detailRefreshId.current) return;
        if (res.success && "trackResult" in res && res.trackResult) {
          setOpen((current) =>
            current?.kind === kind && current.details.tracking_id === trackingId
              ? { ...current, details: res.trackResult }
              : current
          );
        } else {
          console.error("[useDepartmentModals] live detail refresh failed:", res.message);
        }
      }).catch((err) => {
        if (currentRequest === detailRefreshId.current) {
          console.error("[useDepartmentModals] live detail refresh failed:", err);
        }
      });
    },
    {
      enabled: open !== null,
      trackingId: open?.details.tracking_id,
      complaintId: open?.details.id,
      includeUpdates: open !== null,
    }
  );

  const close = () => {
    requestId.current += 1;
    detailRefreshId.current += 1;
    setLoading(null);
    setOpen(null);
  };

  const load = async (trackingId: string, kind: "details" | "updates") => {
    if (loading) return;
    const currentRequest = ++requestId.current;
    setLoading({ trackingId, kind });
    try {
      const res = await getComplaintDetailsDepartment(trackingId);
      if (currentRequest !== requestId.current) return;
      if (res.success && "trackResult" in res && res.trackResult) setOpen({ kind, details: res.trackResult });
      else toast(res.message || "Couldn't open that complaint.", "error");
    } catch (err) {
      if (currentRequest !== requestId.current) return;
      console.error(err);
      toast("Couldn't open that complaint.", "error");
    } finally {
      if (currentRequest === requestId.current) setLoading(null);
    }
  };

  let node: ReactNode = null;
  if (loading) {
    node = <ComplaintLoadingDialog trackingId={loading.trackingId} kind={loading.kind} onClose={close} />;
  } else if (open?.kind === "details") {
    node = (
      <ComplaintDetailsDialog
        key={`details-${open.details.tracking_id}`}
        complaint={open.details as unknown as TrackedComplaint}
        onClose={close}
        showUpdatesButton={false}
        showAiDetails={false}
        allowEvidenceActions   // getEvidenceUrl allows department; remove this prop if the dialog shouldn't offer file buttons
        forStaff
      />
    );
  } else if (open?.kind === "updates") {
    node = <ComplaintUpdatesDialog key={`updates-${open.details.tracking_id}`} complaint={open.details as unknown as TrackedComplaint} onClose={close} />;
  }

  return {
    openDetails: (trackingId: string) => load(trackingId, "details"),
    openUpdates: (trackingId: string) => load(trackingId, "updates"),
    modals: node,
  };
}