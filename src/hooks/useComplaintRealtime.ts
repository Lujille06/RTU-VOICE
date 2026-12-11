"use client";

import { useEffect, useEffectEvent, useId, useRef } from "react";
import { createClient } from "@/lib/supabase/client";

type Options = {
  enabled?: boolean;
  trackingId?: string;
  complaintId?: string;
  includeUpdates?: boolean;
};

export function useComplaintRealtime(
  onChange: () => void,
  { enabled = true, trackingId, complaintId, includeUpdates = false }: Options = {}
) {
  const notify = useEffectEvent(onChange);
  const hookId = useId().replace(/[^a-zA-Z0-9]/g, "");
  const channelGeneration = useRef(0);

  useEffect(() => {
    if (!enabled) return;

    const supabase = createClient();
    let active = true;
    const scope = trackingId ? "tracker" : "all-complaints";
    const channelId = `${hookId}-${++channelGeneration.current}`;
    const complaintChannel = supabase
      .channel(trackingId ? `complaint-tracker:${trackingId}:${channelId}` : `admin-complaints:${channelId}`, {
        config: { postgres_changes_options: { wait: true } },
      })
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "complaints",
          ...(trackingId ? { filter: `tracking_id=eq.${trackingId}` } : {}),
        },
        (payload) => {
          if (!active) return;
          if (process.env.NODE_ENV === "development") {
            console.info("[complaint realtime] change received:", {
              channel: "complaints",
              scope,
              table: "complaints",
              event: payload.eventType,
            });
          }
          notify();
        }
      );
    const subscriptions: [typeof complaintChannel, string][] = [[complaintChannel, "complaints"]];

    if (includeUpdates) {
      const updatesChannel = supabase
        .channel(`complaint-updates:${complaintId ?? trackingId ?? "visible"}:${channelId}`, {
          config: { postgres_changes_options: { wait: true } },
        })
        .on(
          "postgres_changes",
          {
            event: "*",
            schema: "public",
            table: "complaint_updates",
            ...(complaintId ? { filter: `complaint_id=eq.${complaintId}` } : {}),
          },
          (payload) => {
            if (!active) return;
            if (process.env.NODE_ENV === "development") {
              console.info("[complaint realtime] change received:", {
                channel: "complaint-updates",
                table: "complaint_updates",
                event: payload.eventType,
              });
            }
            notify();
          }
        );
      subscriptions.push([updatesChannel, "complaint-updates"]);
    }

    void supabase.realtime.setAuth().then(() => {
      if (!active) return;
      for (const [channel, name] of subscriptions) {
        let subscribedOnce = false;
        channel.subscribe((status, error) => {
          if (!active) return;
          if (status === "SUBSCRIBED") {
            if (process.env.NODE_ENV === "development") {
              console.info("[complaint realtime] subscribed:", { channel: name, scope });
            }
            if (subscribedOnce) notify();
            subscribedOnce = true;
          } else if (status === "CHANNEL_ERROR" || status === "TIMED_OUT") {
            console.warn("[complaint realtime] subscription failed:", {
              status,
              channel: name,
              scope,
              detail: error?.message ?? "No error details returned.",
              cause: error?.cause,
            });
          }
        });
      }
    }).catch((error) => {
      if (active) console.error("[complaint realtime] auth setup failed:", error);
    });

    return () => {
      active = false;
      for (const [channel] of subscriptions) void supabase.removeChannel(channel);
    };
  }, [enabled, trackingId, complaintId, includeUpdates, hookId]);
}

export function usePublicComplaintBroadcast(onChange: () => void, enabled = true) {
  const notify = useEffectEvent(onChange);

  useEffect(() => {
    if (!enabled) return;

    const supabase = createClient();
    let active = true;
    let channel: ReturnType<typeof supabase.channel> | null = null;
    let subscribedOnce = false;

    const subscribe = async () => {
      try {
        await supabase.realtime.setAuth();
        if (!active) return;

        channel = supabase
          .channel("student-public-complaints", { config: { private: true } })
          .on("broadcast", { event: "public_complaints_changed" }, () => {
            if (!active) return;
            if (process.env.NODE_ENV === "development") {
              console.info("[public complaint broadcast] change received");
            }
            notify();
          })
          .subscribe((status, error) => {
            if (!active) return;
            if (status === "SUBSCRIBED") {
              if (process.env.NODE_ENV === "development") {
                console.info("[public complaint broadcast] subscribed");
              }
              if (subscribedOnce) notify();
              subscribedOnce = true;
            } else if (status === "CHANNEL_ERROR" || status === "TIMED_OUT") {
              console.warn("[public complaint broadcast] subscription failed:", {
                status,
                detail: error?.message ?? "No error details returned.",
              });
            }
          });
      } catch (error) {
        if (active) console.error("[public complaint broadcast] setup failed:", error);
      }
    };

    void subscribe();

    return () => {
      active = false;
      if (channel) void supabase.removeChannel(channel);
    };
  }, [enabled]);
}
