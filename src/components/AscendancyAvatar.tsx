"use client";

import { useState } from "react";
import { getAscendancyPortrait } from "@/lib/classes";

export default function AscendancyAvatar({
  name,
  game,
  className = "h-7 w-7",
}: {
  name: string;
  game?: string;
  className?: string;
}) {
  const src = getAscendancyPortrait(name, game);
  const [failedSrc, setFailedSrc] = useState<string | null>(null);

  if (!src || failedSrc === src) {
    return (
      <span
        className={`flex shrink-0 items-center justify-center rounded-full bg-ink/10 font-display text-[11px] font-extrabold text-ink ${className}`}
      >
        {name.trim().charAt(0).toUpperCase()}
      </span>
    );
  }

  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={src}
      alt=""
      width={32}
      height={32}
      loading="lazy"
      onError={() => setFailedSrc(src)}
      className={`shrink-0 rounded-full object-cover object-top ring-1 ring-ink/15 ${className}`}
    />
  );
}
