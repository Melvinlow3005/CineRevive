// src/components/ui/progress.jsx
import * as React from "react";

/**
 * A simple linear progress bar for showing completion percentage.
 * Usage: <Progress value={70} className="h-2" />
 */
export function Progress({ value = 0, className = "" }) {
  const safeValue = Math.max(0, Math.min(100, value));

  return (
    <div
      className={`w-full bg-gray-200 rounded-full overflow-hidden ${className}`}
      role="progressbar"
      aria-valuenow={safeValue}
      aria-valuemin={0}
      aria-valuemax={100}
    >
      <div
        className="bg-primary h-full transition-all duration-500"
        style={{ width: `${safeValue}%` }}
      />
    </div>
  );
}
