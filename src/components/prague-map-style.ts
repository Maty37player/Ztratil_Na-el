import type {
  ExpressionSpecification,
  StyleSpecification,
} from "@maplibre/maplibre-gl-style-spec";
import { pragueBounds, pragueRing } from "@/lib/prague";

export const emptyArea = { type: "FeatureCollection" as const, features: [] };
const outerRing = [
  [14, 49.7],
  [15, 49.7],
  [15, 50.4],
  [14, 50.4],
  [14, 49.7],
];
const mainRoads = ["motorway", "trunk", "primary", "secondary", "tertiary"];
const mainRoadFilter: ExpressionSpecification = [
  "in",
  ["get", "kind"],
  ["literal", mainRoads],
];

export const pragueMapStyle: StyleSpecification = {
  version: 8,
  sources: {
    osm: {
      type: "vector",
      url: "https://vector.openstreetmap.org/shortbread_v1/tilejson.json",
      bounds: [...pragueBounds[0], ...pragueBounds[1]],
    },
    "selected-area": { type: "geojson", data: emptyArea },
    "prague-boundary": {
      type: "geojson",
      data: {
        type: "FeatureCollection",
        features: [
          {
            type: "Feature",
            geometry: { type: "Polygon", coordinates: [outerRing, pragueRing] },
            properties: { outside: true },
          },
          {
            type: "Feature",
            geometry: { type: "LineString", coordinates: pragueRing },
            properties: { outside: false },
          },
        ],
      },
    },
  },
  layers: [
    {
      id: "land",
      type: "background",
      paint: { "background-color": "#252839" },
    },
    {
      id: "parks",
      type: "fill",
      source: "osm",
      "source-layer": "land",
      filter: [
        "in",
        ["get", "kind"],
        [
          "literal",
          [
            "park",
            "forest",
            "wood",
            "grass",
            "meadow",
            "scrub",
            "garden",
            "cemetery",
            "allotments",
            "recreation_ground",
          ],
        ],
      ],
      paint: { "fill-color": "#303e41" },
    },
    {
      id: "water",
      type: "fill",
      source: "osm",
      "source-layer": "water_polygons",
      paint: { "fill-color": "#294663" },
    },
    {
      id: "streams",
      type: "line",
      source: "osm",
      "source-layer": "water_lines",
      filter: ["!=", ["get", "tunnel"], true],
      paint: {
        "line-color": "#385577",
        "line-width": ["interpolate", ["linear"], ["zoom"], 11, 0.5, 16, 2],
      },
    },
    {
      id: "buildings",
      type: "fill",
      source: "osm",
      "source-layer": "buildings",
      minzoom: 14.5,
      paint: {
        "fill-color": "#37394d",
        "fill-opacity": [
          "interpolate",
          ["linear"],
          ["zoom"],
          14.5,
          0,
          16,
          0.85,
        ],
      },
    },
    {
      id: "neighborhood-streets",
      type: "line",
      source: "osm",
      "source-layer": "streets",
      minzoom: 11.5,
      filter: [
        "all",
        ["!=", ["get", "tunnel"], true],
        [
          "in",
          ["get", "kind"],
          [
            "literal",
            [
              "residential",
              "living_street",
              "unclassified",
              "pedestrian",
              "service",
            ],
          ],
        ],
      ],
      layout: { "line-cap": "round", "line-join": "round" },
      paint: {
        "line-color": "#42465c",
        "line-width": [
          "interpolate",
          ["linear"],
          ["zoom"],
          11.5,
          0.35,
          14,
          1.15,
          17,
          6,
        ],
      },
    },
    {
      id: "main-roads",
      type: "line",
      source: "osm",
      "source-layer": "streets",
      filter: ["all", ["!=", ["get", "tunnel"], true], mainRoadFilter],
      layout: { "line-cap": "round", "line-join": "round" },
      paint: {
        "line-color": [
          "case",
          ["==", ["get", "bridge"], true],
          "#737e9b",
          "#595f78",
        ],
        "line-width": [
          "interpolate",
          ["linear"],
          ["zoom"],
          10,
          0.7,
          13,
          2.4,
          17,
          9,
        ],
      },
    },
    {
      id: "area-fill",
      type: "fill",
      source: "selected-area",
      paint: { "fill-color": "#b4befe", "fill-opacity": 0.16 },
    },
    {
      id: "area-line",
      type: "line",
      source: "selected-area",
      paint: {
        "line-color": "#b4befe",
        "line-width": 1.5,
        "line-dasharray": [3, 2],
      },
    },
    {
      id: "districts",
      type: "symbol",
      source: "osm",
      "source-layer": "place_labels",
      filter: [
        "all",
        ["has", "name"],
        [
          "in",
          ["get", "kind"],
          [
            "literal",
            ["city", "town", "suburb", "borough", "quarter", "neighbourhood"],
          ],
        ],
      ],
      layout: {
        "text-field": ["get", "name"],
        "text-font": ["Inter"],
        "text-size": [
          "interpolate",
          ["linear"],
          ["zoom"],
          10,
          ["match", ["get", "kind"], "city", 16, "town", 13, 11],
          15,
          ["match", ["get", "kind"], "city", 19, "town", 16, 14],
        ],
        "text-padding": 8,
        "symbol-sort-key": [
          "match",
          ["get", "kind"],
          "city",
          0,
          "town",
          1,
          "neighbourhood",
          3,
          2,
        ],
      },
      paint: {
        "text-color": "#d1d9f3",
        "text-halo-color": "#252839",
        "text-halo-width": 1.3,
      },
    },
    {
      id: "river-names",
      type: "symbol",
      source: "osm",
      "source-layer": "water_lines_labels",
      minzoom: 12,
      filter: ["all", ["has", "name"], ["==", ["get", "kind"], "river"]],
      layout: {
        "symbol-placement": "line",
        "symbol-spacing": 450,
        "text-field": ["get", "name"],
        "text-font": ["Inter"],
        "text-letter-spacing": 0.1,
        "text-size": 12,
      },
      paint: {
        "text-color": "#a3bad6",
        "text-halo-color": "#294663",
        "text-halo-width": 1,
      },
    },
    {
      id: "street-names",
      type: "symbol",
      source: "osm",
      "source-layer": "street_labels",
      minzoom: 13.5,
      filter: [
        "all",
        ["has", "name"],
        [
          "any",
          mainRoadFilter,
          [
            "in",
            ["get", "kind"],
            [
              "literal",
              ["residential", "living_street", "unclassified", "pedestrian"],
            ],
          ],
        ],
      ],
      layout: {
        "symbol-placement": "line",
        "symbol-spacing": 310,
        "symbol-sort-key": ["case", mainRoadFilter, 0, 1],
        "text-field": ["get", "name"],
        "text-font": ["Inter"],
        "text-size": ["interpolate", ["linear"], ["zoom"], 13.5, 10, 17, 13],
        "text-padding": 6,
      },
      paint: {
        "text-color": ["case", mainRoadFilter, "#b9c2df", "#969fb9"],
        "text-halo-color": "#252839",
        "text-halo-width": 1.1,
      },
    },
    {
      id: "outside-prague",
      type: "fill",
      source: "prague-boundary",
      filter: ["==", ["get", "outside"], true],
      paint: { "fill-color": "#181825", "fill-opacity": 0.88 },
    },
    {
      id: "prague-outline",
      type: "line",
      source: "prague-boundary",
      filter: ["==", ["get", "outside"], false],
      paint: { "line-color": "#66708f", "line-width": 1 },
    },
  ],
};
