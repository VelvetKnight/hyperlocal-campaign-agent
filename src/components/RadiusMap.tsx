"use client";

import dynamic from "next/dynamic";

/** Leaflet touches `window`, so the map only renders in the browser. */
export const RadiusMap = dynamic(() => import("./RadiusMapInner"), {
  ssr: false,
  loading: () => <div className="h-full w-full animate-pulse bg-line/40" aria-label="Loading map" />,
});
