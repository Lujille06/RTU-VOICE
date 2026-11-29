"use client";

import { useHints } from "@/context/HintContext";
import d from "./department.module.css";

export function DepartmentHintToggle() {
  const { hintsEnabled, toggleHints } = useHints();

  return (
    <div className={d.hintToolbarControl}>
      <label className={d.hintToggle}>
        <span>Guidance Hints</span>
        <input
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
