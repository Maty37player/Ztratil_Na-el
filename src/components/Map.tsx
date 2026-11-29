"use client";
import { useEffect, useRef, useState } from "react";
import { LocateFixed, MapPin } from "lucide-react";
import * as maplibregl from "maplibre-gl";
import type { Feature, Polygon } from "geojson";
import { PublicCase } from "@/lib/types";
import { approximatePraguePoint, pragueBounds } from "@/lib/prague";
import { emptyArea, pragueMapStyle } from "./prague-map-style";
maplibregl.setWorkerUrl("/vendor/maplibre-gl-worker.mjs");
const emptyItems: PublicCase[] = [];

function areaCircle(point: [number, number], radius: number): Feature<Polygon> {
  const [lng, lat] = point;
  const latitudeRadius = radius / 111_320;
  const longitudeRadius = latitudeRadius / Math.cos((lat * Math.PI) / 180);
  const ring = Array.from({ length: 64 }, (_, index) => {
    const angle = (index * Math.PI) / 32;
    return [
      lng + Math.cos(angle) * longitudeRadius,
      lat + Math.sin(angle) * latitudeRadius,
    ];
  });
  ring.push(ring[0]);
  return {
    type: "Feature",
    geometry: { type: "Polygon", coordinates: [ring] },
    properties: {},
  };
}

export default function PragueMap({
  items = emptyItems,
  selected,
  onSelect,
  onPick,
  onOutside,
  point,
  radius = 250,
}: {
  items?: PublicCase[];
  selected?: string;
  onSelect?: (id: string) => void;
  onPick?: (point: [number, number]) => void;
  onOutside?: () => void;
  point?: [number, number];
  radius?: number;
}) {
  const container = useRef<HTMLDivElement>(null),
    map = useRef<maplibregl.Map | null>(null),
    [error, setError] = useState("");
  const pins = useRef(new Map<string, HTMLButtonElement>());
  const callbacks = useRef({ onSelect, onPick, onOutside });
  useEffect(() => {
    callbacks.current = { onSelect, onPick, onOutside };
  }, [onSelect, onPick, onOutside]);
  function pick(point: [number, number]) {
    if (!callbacks.current.onPick) return;
    const inside = approximatePraguePoint(point);
    if (inside) callbacks.current.onPick(inside);
    else callbacks.current.onOutside?.();
  }
  useEffect(() => {
    if (!container.current) return;
    let instance: maplibregl.Map;
    try {
      instance = new maplibregl.Map({
        container: container.current,
        center: [14.428, 50.083],
        zoom: 12.1,
        maxZoom: 17,
        maxBounds: pragueBounds,
        attributionControl: { compact: false },
        style: pragueMapStyle,
        locale: {
          "Map.Title": "Mapa Prahy",
          "NavigationControl.ZoomIn": "Přiblížit",
          "NavigationControl.ZoomOut": "Oddálit",
        },
      });
      map.current = instance;
      instance.addControl(
        new maplibregl.NavigationControl({ showCompass: false }),
        "top-right",
      );
      instance.on("click", (e) => pick([e.lngLat.lng, e.lngLat.lat]));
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
    const instance = map.current;
    if (!instance) return;
    const elements = pins.current;
    const markers = items.map((item) => {
      const el = document.createElement("button");
      el.type = "button";
      el.className = `map-pin ${item.kind}`;
      el.setAttribute(
        "aria-label",
        `${item.kind === "lost" ? "Ztráta" : "Nález"}: ${item.title}`,
      );
      el.addEventListener("click", (e) => {
        e.stopPropagation();
        callbacks.current.onSelect?.(item.id);
      });
      elements.set(item.id, el);
      return new maplibregl.Marker({ element: el })
        .setLngLat(item.coordinates)
        .addTo(instance);
    });
    return () => {
      markers.forEach((marker) => marker.remove());
      elements.clear();
    };
  }, [items]);
  useEffect(() => {
    for (const [id, element] of pins.current) {
      element.classList.toggle("selected", id === selected);
      element.setAttribute("aria-pressed", String(id === selected));
    }
  }, [items, selected]);
  useEffect(() => {
    const instance = map.current;
    if (!instance || !point) return;
    instance.easeTo({ center: point, duration: 250 });
    const element = document.createElement("span");
    element.className = "map-pin map-point";
    element.setAttribute("aria-hidden", "true");
    const marker = new maplibregl.Marker({ element })
      .setLngLat(point)
      .addTo(instance);
    return () => {
      marker.remove();
    };
  }, [point]);
  useEffect(() => {
    const instance = map.current;
    if (!instance) return;
    const active = items.find((item) => item.id === selected);
    const center = point ?? active?.coordinates;
    const draw = () =>
      instance
        .getSource<maplibregl.GeoJSONSource>("selected-area")
        ?.setData(
          center
            ? areaCircle(center, point ? radius : (active?.radius ?? 100))
            : emptyArea,
        );
    if (instance.getSource("selected-area")) draw();
    else instance.on("load", draw);
    return () => {
      instance.off("load", draw);
    };
  }, [point, radius, items, selected]);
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
        <MapPin size={15} aria-hidden="true" />
        {onPick ? "Vyber přibližné místo" : "Praha · přibližné lokality"}
      </div>
      {onPick && !error && (
        <button
          type="button"
          className="map-center"
          onClick={() => {
            const center = map.current?.getCenter();
            if (center) pick([center.lng, center.lat]);
          }}
        >
          <LocateFixed size={16} aria-hidden="true" />
          Použít střed mapy
        </button>
      )}
    </div>
  );
}
