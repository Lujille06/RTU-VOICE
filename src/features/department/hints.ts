export interface ComplaintRow {
  trackingId: string;
  status: "Assigned" | "In progress" | "Resolved";
  hasUpdates: boolean;
}

export interface HintRule {
  id: string;
  trigger: "CLICK_UPDATE_STATUS" | "CLICK_THREE_DOTS";
  condition: (row: ComplaintRow) => boolean;
  message: string;
  targetId: "update-status-btn" | "three-dots-btn";
}

export const HINT_RULES: HintRule[] = [
  {
    id: "acknowledge-assigned",
    trigger: "CLICK_UPDATE_STATUS",
    condition: (row) => row.status === "Assigned",
    message: "Move to In progress to acknowledge this complaint within your SLA.",
    targetId: "update-status-btn",
  },
  {
    id: "return-before-lock",
    trigger: "CLICK_THREE_DOTS",
    condition: (row) => row.status === "Assigned",
    message: "You can return this complaint to Admin while it is still Assigned.",
    targetId: "three-dots-btn",
  },
  {
    id: "log-update-in-progress",
    trigger: "CLICK_THREE_DOTS",
    condition: (row) => row.status === "In progress",
    message: "Select 'Add update' to log progress notes for this complaint.",
    targetId: "three-dots-btn",
  },
  {
    id: "resolve-after-update",
    trigger: "CLICK_UPDATE_STATUS",
    condition: (row) => row.status === "In progress" && row.hasUpdates,
    message: "All done? Move to Resolved to close this complaint.",
    targetId: "update-status-btn",
  },
  {
    id: "view-updates-resolved",
    trigger: "CLICK_THREE_DOTS",
    condition: (row) => row.status === "Resolved",
    message: "Select 'View updates' to review the progress notes for this complaint.",
    targetId: "three-dots-btn",
  },
];
