"use client";

import { useEffect, useEffectEvent, useId, useRef } from "react";
import { createClient } from "@/lib/supabase/client";

type Options = {
  includeComplaintCountChanges?: boolean;
};

export function useSuperAdminRealtime(onChange: () => void, { includeComplaintCountChanges = false }: Options = {}) {
  const notify = useEffectEvent(onChange);
  const hookId = useId().replace(/[^a-zA-Z0-9]/g, "");
  const channelGeneration = useRef(0);

  useEffect(() => {
    const supabase = createClient();
    let active = true;
    let tablesChannel: ReturnType<typeof supabase.channel> | null = null;
    let complaintsChannel: ReturnType<typeof supabase.channel> | null = null;
    let tablesSubscribed = false;
    const tableChannelId = `${hookId}-${++channelGeneration.current}`;

    const subscribe = async () => {
      try {
        await supabase.realtime.setAuth();
        if (!active) return;

        tablesChannel = supabase
          .channel(`superadmin-table-refresh:${tableChannelId}`)
          .on("postgres_changes", { event: "*", schema: "public", table: "users" }, () => {
            if (!active) return;
            if (process.env.NODE_ENV === "development") {
              console.info("[superadmin realtime] users change received");
            }
            notify();
          })
          .on("postgres_changes", { event: "*", schema: "public", table: "departments" }, () => {
            if (!active) return;
            if (process.env.NODE_ENV === "development") {
              console.info("[superadmin realtime] departments change received");
            }
            notify();
          })
          .subscribe((status, error) => {
            if (!active) return;
            if (status === "SUBSCRIBED") {
              if (process.env.NODE_ENV === "development") {
                console.info("[superadmin realtime] table subscriptions ready");
              }
              if (tablesSubscribed) notify();
              tablesSubscribed = true;
            } else if (status === "CHANNEL_ERROR" || status === "TIMED_OUT") {
              console.warn("[superadmin realtime] table subscription failed:", {
                status,
                detail: error?.message ?? "No error details returned.",
              });
            }
          });

        if (includeComplaintCountChanges) {
          let complaintsSubscribed = false;
          complaintsChannel = supabase
            .channel("superadmin-department-counts", { config: { private: true } })
            .on("broadcast", { event: "department_complaint_counts_changed" }, () => {
              if (!active) return;
              if (process.env.NODE_ENV === "development") {
                console.info("[superadmin realtime] complaint count change received");
              }
              notify();
            })
            .subscribe((status, error) => {
              if (!active) return;
              if (status === "SUBSCRIBED") {
                if (process.env.NODE_ENV === "development") {
                  console.info("[superadmin realtime] complaint count broadcast ready");
                }
                if (complaintsSubscribed) notify();
                complaintsSubscribed = true;
              } else if (status === "CHANNEL_ERROR" || status === "TIMED_OUT") {
                console.warn("[superadmin realtime] complaint count subscription failed:", {
                  status,
                  detail: error?.message ?? "No error details returned.",
                });
              }
            });
        }
      } catch (error) {
        if (active) console.error("[superadmin realtime] setup failed:", error);
      }
    };

    void subscribe();

    return () => {
      active = false;
      if (tablesChannel) void supabase.removeChannel(tablesChannel);
      if (complaintsChannel) void supabase.removeChannel(complaintsChannel);
    };
  }, [includeComplaintCountChanges, hookId]);
}
