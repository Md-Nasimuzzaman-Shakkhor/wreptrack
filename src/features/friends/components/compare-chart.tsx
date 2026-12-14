"use client";

import dynamic from "next/dynamic";

/** The chart library is only downloaded on the compare page, and never on the server. */
export const CompareChartLazy = dynamic(() => import("./compare-chart-inner"), {
  ssr: false,
  loading: () => <div className="h-64 w-full animate-pulse rounded-sm bg-carbon" aria-hidden />,
});
