"use client";

import React, { useEffect, useState } from "react";

export function FlashCountdown({ endAt }: { endAt: string }) {
  const [remaining, setRemaining] = useState({ days: 0, hours: 0, minutes: 0, seconds: 0 });

  useEffect(() => {
    const update = () => {
      const diff = Math.max(0, new Date(endAt).getTime() - Date.now());
      const days = Math.floor(diff / 86400000);
      const hours = Math.floor((diff % 86400000) / 3600000);
      const minutes = Math.floor((diff % 3600000) / 60000);
      const seconds = Math.floor((diff % 60000) / 1000);
      setRemaining({ days, hours, minutes, seconds });
    };
    update();
    const id = setInterval(update, 1000);
    return () => clearInterval(id);
  }, [endAt]);

  const pad = (n: number) => String(n).padStart(2, "0");

  return (
    <div className="inline-flex items-center gap-1.5 font-mono text-xs tabular-nums">
      {[
        { label: "D", val: pad(remaining.days) },
        { label: "H", val: pad(remaining.hours) },
        { label: "M", val: pad(remaining.minutes) },
        { label: "S", val: pad(remaining.seconds) },
      ].map((seg) => (
        <div
          key={seg.label}
          className="flex items-center gap-0.5 rounded-sm border border-border-strong bg-surface px-2 py-1 text-primary"
        >
          <span className="font-semibold">{seg.val}</span>
          <span className="text-[10px] text-muted">{seg.label}</span>
        </div>
      ))}
    </div>
  );
}
