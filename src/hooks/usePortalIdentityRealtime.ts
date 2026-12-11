"use client";

import { useEffect, useEffectEvent, useId, useRef } from "react";
import type { CurrentUser } from "@/features/auth/guards";
import { createClient } from "@/lib/supabase/client";

type IdentityTable = "users" | "departments";

export function usePortalIdentityRealtime(
  user: CurrentUser,
  onChange: (table?: IdentityTable, record?: Record<string, unknown>) => void
) {
  const notify = useEffectEvent(onChange);
  const hookId = useId().replace(/[^a-zA-Z0-9]/g, "");
  const channelGeneration = useRef(0);

  useEffect(() => {
    const supabase = createClient();
    let active = true;
    let subscribedOnce = false;
    const channelId = `${hookId}-${++channelGeneration.current}`;
    const channel = supabase
      .channel(`portal-identity:${channelId}`)
      .on(
        "postgres_changes",
        { event: "UPDATE", schema: "public", table: "users", filter: `id=eq.${user.id}` },
        (payload) => {
          if (active) notify("users", payload.new);
        }
      );

    if (user.role === "admin") {
      channel.on("postgres_changes", { event: "*", schema: "public", table: "departments" }, (payload) => {
        if (active) notify("departments", payload.new);
      });
    } else if (user.role === "department" && user.departmentId !== null) {
      channel.on(
        "postgres_changes",
        { event: "*", schema: "public", table: "departments", filter: `id=eq.${user.departmentId}` },
        (payload) => {
          if (active) notify("departments", payload.new);
        }
      );
    }

    const subscribe = async () => {
      try {
        await supabase.realtime.setAuth();
        if (!active) return;

        channel.subscribe((status, error) => {
          if (!active) return;
          if (status === "SUBSCRIBED") {
            if (subscribedOnce) notify();
            subscribedOnce = true;
          } else if (status === "CHANNEL_ERROR" || status === "TIMED_OUT") {
            console.warn("[portal identity realtime] subscription failed:", {
              status,
              role: user.role,
              detail: error?.message ?? "No error details returned.",
            });
          }
        });
      } catch (error) {
        if (active) console.error("[portal identity realtime] setup failed:", error);
      }
    };

    void subscribe();

    return () => {
      active = false;
      void supabase.removeChannel(channel);
    };
  }, [hookId, user.departmentId, user.id, user.role]);
}
