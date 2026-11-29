"use client";

import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { useHints } from "@/context/HintContext";
import type { HintRule } from "@/features/department/hints";
import d from "./department.module.css";

type AvoidRect = { top: number; left: number; width: number; height: number };
type Position = { top: number; left: number };

function overlaps(a: AvoidRect, b: AvoidRect): boolean {
  return a.left < b.left + b.width && a.left + a.width > b.left && a.top < b.top + b.height && a.top + a.height > b.top;
}

function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(value, max));
}

export function HintAnchor({
  targetId,
  trackingId,
  children,
  avoidRect,
}: {
  targetId: HintRule["targetId"];
  trackingId: string;
  children: ReactNode;
  avoidRect?: AvoidRect | null;
}) {
  const { activeHint, dismissHint } = useHints();
  const targetRef = useRef<HTMLSpanElement>(null);
  const popoverRef = useRef<HTMLDivElement>(null);
  const [position, setPosition] = useState<Position | null>(null);
  const isActive = activeHint?.trackingId === trackingId && activeHint.rule.targetId === targetId;
  const avoidTop = avoidRect?.top;
  const avoidLeft = avoidRect?.left;
  const avoidWidth = avoidRect?.width;
  const avoidHeight = avoidRect?.height;

  useEffect(() => {
    if (!isActive) return;

    const dismissOnOutsidePointer = (event: PointerEvent) => {
      if (!(event.target instanceof Node)) return;
      if (popoverRef.current?.contains(event.target) || targetRef.current?.contains(event.target)) return;
      dismissHint(false);
    };

    document.addEventListener("pointerdown", dismissOnOutsidePointer);
    return () => document.removeEventListener("pointerdown", dismissOnOutsidePointer);
  }, [dismissHint, isActive]);

  useLayoutEffect(() => {
    if (!isActive) {
      setPosition(null);
      return;
    }

    const updatePosition = () => {
      const target = targetRef.current?.getBoundingClientRect();
      const popover = popoverRef.current?.getBoundingClientRect();
      if (!target || !popover) return;

      const gutter = 12;
      const gap = 10;
      const width = popover.width;
      const height = popover.height;
      const mobile = window.matchMedia("(max-width: 640px)").matches;
      const targetRect = { top: target.top, left: target.left, width: target.width, height: target.height };
      const menuRect = avoidTop !== undefined && avoidLeft !== undefined && avoidWidth !== undefined && avoidHeight !== undefined
        ? { top: avoidTop, left: avoidLeft, width: avoidWidth, height: avoidHeight }
        : null;

      if (!mobile) {
        let left = target.left - width - gap;
        let top = target.top + (target.height - height) / 2;
        const cardRect = { top, left, width, height };

        if (menuRect && overlaps(cardRect, menuRect)) {
          left = menuRect.left - width - gap;
          if (left < gutter) {
            left = clamp(target.left + target.width - width, gutter, window.innerWidth - width - gutter);
            const candidates = [
              target.top - height - gap,
              target.bottom + gap,
              gutter,
              window.innerHeight - height - gutter,
            ].map((candidate) => clamp(candidate, gutter, window.innerHeight - height - gutter));
            const clearTop = candidates.find((candidate) => {
              const card = { top: candidate, left, width, height };
              return !overlaps(card, targetRect) && !overlaps(card, menuRect);
            });
            if (clearTop === undefined) {
              setPosition(null);
              return;
            }
            top = clearTop;
          }
        }

        setPosition({
          top: clamp(top, gutter, window.innerHeight - height - gutter),
          left: clamp(left, gutter, window.innerWidth - width - gutter),
        });
        return;
      }

      const left = clamp(target.left + (target.width - width) / 2, gutter, window.innerWidth - width - gutter);
      const candidates = [
        target.top - height - gap,
        target.bottom + gap,
        gutter,
        window.innerHeight - height - gutter,
      ].map((top) => clamp(top, gutter, window.innerHeight - height - gutter));
      const top = candidates.find((candidate) => {
        const card = { top: candidate, left, width, height };
        return !overlaps(card, targetRect) && (!menuRect || !overlaps(card, menuRect));
      });
      if (top === undefined) {
        setPosition(null);
        return;
      }
      setPosition({ top, left });
    };

    updatePosition();
    window.addEventListener("resize", updatePosition);
    document.addEventListener("scroll", updatePosition, true);
    return () => {
      window.removeEventListener("resize", updatePosition);
      document.removeEventListener("scroll", updatePosition, true);
    };
  }, [activeHint, avoidHeight, avoidLeft, avoidTop, avoidWidth, isActive]);

  return (
    <span className={d.hintAnchor} ref={targetRef}>
      {children}
      {isActive && typeof document !== "undefined"
        ? createPortal(
            <div
              ref={popoverRef}
              className={d.hintPopover}
              role="status"
              aria-live="polite"
              style={{
                position: "fixed",
                top: position?.top ?? 0,
                left: position?.left ?? 0,
                visibility: position ? "visible" : "hidden",
              }}
            >
              <p>{activeHint?.rule.message}</p>
              <div className={d.hintActions}>
                <button type="button" className={d.hintDismiss} onClick={() => dismissHint(true)}>
                  Don&apos;t show again
                </button>
                <button type="button" className={d.hintGotIt} onClick={() => dismissHint(false)}>
                  Got it
                </button>
              </div>
            </div>,
            document.body,
          )
        : null}
    </span>
  );
}
