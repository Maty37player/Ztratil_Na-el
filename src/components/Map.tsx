"use client";
import { useEffect, useRef, useState } from "react";
import * as maplibregl from "maplibre-gl";
import { PublicCase } from "@/lib/types";
maplibregl.setWorkerUrl("/vendor/maplibre-gl-worker.mjs");
export default function Map({
  items = [],
  selected,
  onSelect,
  onPick,
  point,
}: {
  items?: PublicCase[];
  selected?: string;
  onSelect?: (id: string) => void;
  onPick?: (point: [number, number]) => void;
  point?: [number, number];
}) {
  const container = useRef<HTMLDivElement>(null),
    map = useRef<maplibregl.Map | null>(null),
    [error, setError] = useState("");
  const callbacks = useRef({ onSelect, onPick });
  useEffect(() => {
    callbacks.current = { onSelect, onPick };
  }, [onSelect, onPick]);
  useEffect(() => {
    if (!container.current) return;
    let instance: maplibregl.Map;
    try {
      instance = new maplibregl.Map({
        container: container.current,
        center: [14.428, 50.083],
        zoom: 12.1,
        maxZoom: 17,
        style: {
          version: 8,
          sources: {
            osm: {
              type: "raster",
              tiles: ["https://tile.openstreetmap.org/{z}/{x}/{y}.png"],
              tileSize: 256,
              attribution:
                '© <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer">OpenStreetMap</a>',
            },
          },
          layers: [
            {
              id: "osm",
              type: "raster",
              source: "osm",
              paint: { "raster-saturation": -0.75, "raster-contrast": -0.12 },
            },
          ],
        },
      });
      map.current = instance;
      instance.addControl(
        new maplibregl.NavigationControl({ showCompass: false }),
        "top-right",
      );
      instance.on("click", (e) =>
        callbacks.current.onPick?.([
          Math.round(e.lngLat.lng * 1000) / 1000,
          Math.round(e.lngLat.lat * 1000) / 1000,
        ]),
      );
      instance.on("error", () =>
        setError(
          "Mapový podklad je nedostupný. Zkontrolujte připojení k internetu.",
        ),
      );
      instance.on("idle", () => setError(""));
      const observer = new ResizeObserver(() => instance.resize());
      observer.observe(container.current);
      return () => {
        observer.disconnect();
        instance.remove();
        map.current = null;
      };
    } catch {
      // Initialization failure must be reflected in the client UI after WebGL creation.
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setError("Mapu nelze spustit. Prohlížeč musí podporovat WebGL.");
    }
  }, []);
  useEffect(() => {
    if (!map.current) return;
    const markers = items.map((item) => {
      const el = document.createElement("button");
      el.type = "button";
      el.className = `map-pin ${item.kind} ${selected === item.id ? "selected" : ""}`;
      el.setAttribute(
        "aria-label",
        `${item.kind === "lost" ? "Ztráta" : "Nález"}: ${item.title}`,
      );
      el.textContent =
        item.category === "Klíče"
          ? "⌘"
          : item.category === "Elektronika"
            ? "♫"
            : item.category === "Batohy a tašky"
              ? "▣"
              : item.category === "Peněženky"
                ? "▤"
                : "◇";
      el.addEventListener("click", (e) => {
        e.stopPropagation();
        callbacks.current.onSelect?.(item.id);
      });
      return new maplibregl.Marker({ element: el })
        .setLngLat(item.coordinates)
        .addTo(map.current!);
    });
    return () => markers.forEach((m) => m.remove());
  }, [items, selected]);
  useEffect(() => {
    if (!map.current || !point) return;
    const marker = new maplibregl.Marker({ color: "#145c45" })
      .setLngLat(point)
      .addTo(map.current);
    return () => {
      marker.remove();
    };
  }, [point]);
  useEffect(() => {
    const item = items.find((i) => i.id === selected);
    if (item && map.current)
      map.current.flyTo({
        center: item.coordinates,
        zoom: 13.5,
        duration: 700,
      });
  }, [selected, items]);
  return (
    <div className="map-shell">
      <div className="map-canvas" ref={container} />
      {error && (
        <div role="alert" className="map-error">
          {error}
        </div>
      )}
      <div className="map-label">
        {onPick
          ? "Kliknutím vyberte přibližné místo"
          : "Praha · přibližné lokality"}
      </div>
    </div>
  );
}
