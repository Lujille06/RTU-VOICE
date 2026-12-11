"use client";

import { useId } from "react";
import { useHints } from "@/context/HintContext";
import d from "./department.module.css";

export function DepartmentHintToggle() {
  const { hintsEnabled, toggleHints } = useHints();
  const inputId = useId();

  return (
    <div className={d.hintToolbarControl}>
      <label className={d.hintToggle} htmlFor={inputId}>
        <span>Guidance Hints</span>
        <input
          id={inputId}
          name="guidance-hints"
          type="checkbox"
          role="switch"
          className={d.hintSwitch}
          checked={hintsEnabled}
          onChange={toggleHints}
          aria-label="Guidance Hints"
        />
      </label>
    </div>
  );
}
