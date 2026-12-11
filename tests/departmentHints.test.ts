import { describe, expect, it } from "vitest";
import { HINT_RULES, type ComplaintRow } from "@/features/department/hints";

const row = (status: ComplaintRow["status"], hasUpdates = false): ComplaintRow => ({
  trackingId: "RTU-123",
  status,
  hasUpdates,
});

describe("department complaint hint rules", () => {
  it("suggests acknowledging assigned complaints on status interaction", () => {
    const rule = HINT_RULES.find((candidate) =>
      candidate.trigger === "CLICK_UPDATE_STATUS" && candidate.condition(row("Assigned")),
    );

    expect(rule?.id).toBe("acknowledge-assigned");
    expect(rule?.targetId).toBe("update-status-btn");
  });

  it("warns assigned complaints before opening the action menu", () => {
    const rule = HINT_RULES.find((candidate) =>
      candidate.trigger === "CLICK_THREE_DOTS" && candidate.condition(row("Assigned")),
    );

    expect(rule?.id).toBe("return-before-lock");
    expect(rule?.targetId).toBe("three-dots-btn");
  });

  it("suggests adding an update for in-progress complaints, whether or not updates exist", () => {
    const rule = HINT_RULES.find((candidate) =>
      candidate.trigger === "CLICK_THREE_DOTS" && candidate.condition(row("In progress")),
    );

    expect(rule?.id).toBe("log-update-in-progress");
    expect(HINT_RULES.some((candidate) =>
      candidate.trigger === "CLICK_THREE_DOTS" &&
      candidate.condition(row("In progress", true)) &&
      candidate.id === "log-update-in-progress",
    )).toBe(true);
  });

  it("suggests resolution after an update and viewing updates for resolved complaints", () => {
    const rule = HINT_RULES.find((candidate) =>
      candidate.trigger === "CLICK_UPDATE_STATUS" && candidate.condition(row("In progress", true)),
    );
    const resolvedRule = HINT_RULES.find((candidate) =>
      candidate.trigger === "CLICK_THREE_DOTS" && candidate.condition(row("Resolved", true)),
    );

    expect(rule?.id).toBe("resolve-after-update");
    expect(resolvedRule?.id).toBe("view-updates-resolved");
  });
});
