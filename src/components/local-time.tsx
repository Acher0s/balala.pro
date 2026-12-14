"use client";

import { useEffect, useState } from "react";

/**
 * A moment shown in the viewer's own time zone. Server components format dates in the server's
 * zone (UTC in production), so the first render says UTC and the browser swaps in local time.
 */
export function LocalTime({
  iso,
  options,
}: {
  iso: string;
  options?: Intl.DateTimeFormatOptions;
}) {
  const [local, setLocal] = useState<string | null>(null);
  useEffect(() => {
    setLocal(new Date(iso).toLocaleString("en-GB", options));
  }, [iso, options]);
  const date = new Date(iso);
  return (
    <time dateTime={iso} title={date.toISOString()}>
      {local ??
        `${date.toLocaleString("en-GB", { ...options, timeZone: "UTC" })} UTC`}
    </time>
  );
}
