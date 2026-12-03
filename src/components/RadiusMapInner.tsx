"use client";

import { Circle, CircleMarker, MapContainer, TileLayer, Tooltip, useMap } from "react-leaflet";
import { useEffect } from "react";

export interface MapOutlet {
  id: string;
  name: string;
  lat: number;
  lng: number;
  radiusKm: number;
}

function Fit({ outlets, padRight = 12 }: { outlets: MapOutlet[]; padRight?: number }) {
  const map = useMap();
  useEffect(() => {
    if (!outlets.length) return;
    const pad = Math.max(...outlets.map((o) => o.radiusKm)) / 111;
    const lats = outlets.map((o) => o.lat);
    const lngs = outlets.map((o) => o.lng);
    map.fitBounds(
      [
        [Math.min(...lats) - pad, Math.min(...lngs) - pad],
        [Math.max(...lats) + pad, Math.max(...lngs) + pad],
      ],
      { paddingTopLeft: [12, 12], paddingBottomRight: [padRight, 12] }
    );
  }, [map, outlets, padRight]);
  return null;
}

export default function RadiusMapInner({
  outlets,
  interactive = true,
  dots,
  padRight,
}: {
  outlets: MapOutlet[];
  interactive?: boolean;
  /** Optional customer dots, e.g. simulated people who opened a chat. */
  dots?: { lat: number; lng: number }[];
  /** Keeps the circle clear of anything overlaid on the map's right side. */
  padRight?: number;
}) {
  const center = outlets[0] ?? { lat: 12.9345, lng: 77.6194 };
  return (
    <MapContainer
      center={[center.lat, center.lng]}
      zoom={13}
      scrollWheelZoom={false}
      dragging={interactive}
      zoomControl={interactive}
      doubleClickZoom={interactive}
      attributionControl
      className="h-full w-full"
    >
      <TileLayer
        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>, &copy; <a href="https://carto.com/attributions">CARTO</a>'
        url="https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}{r}.png"
      />
      <Fit outlets={outlets} padRight={padRight} />
      {outlets.map((o) => (
        <Circle
          key={`r-${o.id}`}
          center={[o.lat, o.lng]}
          radius={o.radiusKm * 1000}
          pathOptions={{ color: "#e3a11c", weight: 2, fillColor: "#e3a11c", fillOpacity: 0.12, dashArray: "6 6" }}
        />
      ))}
      {dots?.map((d, i) => (
        <CircleMarker
          key={`d-${i}`}
          center={[d.lat, d.lng]}
          radius={3}
          pathOptions={{ color: "#2b6a3c", fillColor: "#2b6a3c", fillOpacity: 0.85, weight: 0 }}
        />
      ))}
      {outlets.map((o) => (
        <CircleMarker
          key={`p-${o.id}`}
          center={[o.lat, o.lng]}
          radius={7}
          pathOptions={{ color: "#16202a", fillColor: "#16202a", fillOpacity: 1, weight: 3 }}
        >
          <Tooltip direction="top" offset={[0, -6]} permanent={outlets.length <= 2}>
            {o.name} · {o.radiusKm} km
          </Tooltip>
        </CircleMarker>
      ))}
    </MapContainer>
  );
}
