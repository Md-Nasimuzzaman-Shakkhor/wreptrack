"use client";

import dynamic from "next/dynamic";

/** The chart library is only downloaded on pages that draw a chart, and never on the server. */
export const ProgressChartLazy = dynamic(() => import("./progress-chart"), {
  ssr: false,
  loading: () => <div className="h-64 w-full animate-pulse rounded-sm bg-carbon" aria-hidden />,
});
