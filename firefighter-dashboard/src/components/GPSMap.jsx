import { useEffect, useRef, useState } from "react";
import maplibregl from "maplibre-gl";

const DEFAULT_CENTER = [16.524151, 80.613785];
const OPEN_VECTOR_STYLE_URL = "https://tiles.openfreemap.org/styles/liberty";
const RASTER_FALLBACK_STYLE = {
  version: 8,
  sources: {
    osm: {
      type: "raster",
      tiles: [
        "https://a.tile.openstreetmap.org/{z}/{x}/{y}.png",
        "https://b.tile.openstreetmap.org/{z}/{x}/{y}.png",
        "https://c.tile.openstreetmap.org/{z}/{x}/{y}.png",
      ],
      tileSize: 256,
      attribution: "&copy; OpenStreetMap contributors",
      maxzoom: 19,
    },
    terrain: {
      type: "raster-dem",
      tiles: ["https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{z}/{x}/{y}.png"],
      tileSize: 256,
      encoding: "terrarium",
      maxzoom: 14,
    },
  },
  layers: [
    {
      id: "osm-base",
      type: "raster",
      source: "osm",
      minzoom: 0,
      maxzoom: 22,
    },
  ],
  terrain: {
    source: "terrain",
    exaggeration: 1.2,
  },
};

function getMarkerHTML(unitLabel) {
  const title = `${unitLabel} · LIVE`;

  return `
    <div class="ff-marker-root ff-marker-live" title="${title}">
      <div class="ff-marker-core">
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#ffffff" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
          <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/>
        </svg>
      </div>
      <div class="ff-marker-tail"></div>
      <div class="ff-marker-label">${title}</div>
    </div>
  `;
}

function getPopupHTML(unitLabel, lat, lng) {
  return `
    <div style="font-family: 'Space Grotesk', sans-serif; min-width: 185px; color: #f1f5f9;">
      <div style="font-weight: 700; font-size: 13px; margin-bottom: 4px; color: #fb923c;">
        ${unitLabel} · LIVE GPS
      </div>
      <div style="font-family: 'JetBrains Mono', monospace; font-size: 11px; color: #cbd5e1;">
        LAT ${lat.toFixed(6)}<br/>
        LNG ${lng.toFixed(6)}
      </div>
      <div style="font-size: 10px; color: #94a3b8; margin-top: 4px;">
        Live unit coordinates
      </div>
    </div>
  `;
}

export default function GPSMap({ gps, unitLabel = "FF-01" }) {
  const lat = gps?.lat ?? DEFAULT_CENTER[0];
  const lng = gps?.lng ?? DEFAULT_CENTER[1];
  const mapContainerRef = useRef(null);
  const mapRef = useRef(null);
  const markerRef = useRef(null);
  const popupRef = useRef(null);
  const hasFallbackRef = useRef(false);
  const [mapError, setMapError] = useState(false);

  useEffect(() => {
    if (!mapContainerRef.current || mapRef.current) return;

    const map = new maplibregl.Map({
      container: mapContainerRef.current,
      style: OPEN_VECTOR_STYLE_URL,
      center: [lng, lat],
      zoom: 15,
      pitch: 62,
      bearing: -20,
      antialias: true,
    });

    map.addControl(new maplibregl.NavigationControl({ showCompass: true }), "bottom-right");

    map.on("load", () => {
      setMapError(false);
      hasFallbackRef.current = false;

      const has3DBuildingLayer = !!map.getLayer("building-3d");
      if (has3DBuildingLayer) {
        map.setLayoutProperty("building-3d", "visibility", "visible");
      } else {
        const style = map.getStyle();
        const vectorSourceName = Object.keys(style?.sources || {}).find(
          (sourceName) => style.sources[sourceName]?.type === "vector"
        );
        const symbolLayerId = style?.layers?.find((layer) => layer.type === "symbol")?.id;

        if (vectorSourceName && !map.getLayer("firefighter-buildings-3d")) {
          map.addLayer(
            {
              id: "firefighter-buildings-3d",
              source: vectorSourceName,
              "source-layer": "building",
              type: "fill-extrusion",
              minzoom: 14,
              paint: {
                "fill-extrusion-color": "#94a3b8",
                "fill-extrusion-height": ["coalesce", ["get", "render_height"], ["get", "height"], 12],
                "fill-extrusion-base": ["coalesce", ["get", "render_min_height"], ["get", "min_height"], 0],
                "fill-extrusion-opacity": 0.72,
              },
            },
            symbolLayerId
          );
        }
      }

      map.resize();
    });

    map.on("error", () => {
      if (!hasFallbackRef.current) {
        hasFallbackRef.current = true;
        try {
          map.setStyle(RASTER_FALLBACK_STYLE);
          return;
        } catch (e) {
          console.warn("Failed to switch map fallback style", e);
        }
      }
      setMapError(true);
    });

    const handleResize = () => map.resize();
    window.addEventListener("resize", handleResize);

    const markerElement = document.createElement("div");
    markerElement.className = "ff-marker-host";
    markerElement.innerHTML = getMarkerHTML(unitLabel);

    const popup = new maplibregl.Popup({ offset: 24 });
    popupRef.current = popup;
    popup.setHTML(getPopupHTML(unitLabel, lat, lng));

    markerRef.current = new maplibregl.Marker({ element: markerElement, anchor: "bottom" })
      .setLngLat([lng, lat])
      .setPopup(popup)
      .addTo(map);

    mapRef.current = map;

    return () => {
      window.removeEventListener("resize", handleResize);
      markerRef.current?.remove();
      mapRef.current?.remove();
      markerRef.current = null;
      popupRef.current = null;
      mapRef.current = null;
    };
  }, [lat, lng, unitLabel]);

  useEffect(() => {
    if (!mapRef.current || !markerRef.current || !popupRef.current) return;

    const markerElement = markerRef.current.getElement();
    markerElement.className = "ff-marker-host";
    markerElement.innerHTML = getMarkerHTML(unitLabel);
    markerRef.current.setLngLat([lng, lat]);
    popupRef.current.setHTML(getPopupHTML(unitLabel, lat, lng));
    mapRef.current.easeTo({ center: [lng, lat], duration: 1000 });
  }, [lat, lng, unitLabel]);

  return (
    <div className="rounded-2xl border border-slate-800/90 bg-[#111723]/90 backdrop-blur-md overflow-hidden h-full flex flex-col shadow-lg">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 border-b border-slate-800/90 bg-[#0d121c]/80">
        <div className="flex items-center gap-2.5">
          <span className="w-7 h-7 rounded-lg bg-slate-800/90 border border-slate-700/70 flex items-center justify-center text-orange-400">
            <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <polygon points="3 6 9 3 15 6 21 3 21 18 15 21 9 18 3 21" />
              <line x1="9" y1="3" x2="9" y2="18" />
              <line x1="15" y1="6" x2="15" y2="21" />
            </svg>
          </span>
          <div>
            <span className="text-xs font-semibold text-slate-200 uppercase tracking-[0.14em] block leading-none">
              Tactical GPS · 3D
            </span>
            <span className="text-[10px] font-mono text-emerald-400">
              LIVE SATELLITE LOCK
            </span>
          </div>
        </div>

        <div className="flex items-center gap-2 text-[11px] font-mono tabular-nums">
          <span className="px-2 py-0.5 rounded-md bg-slate-800/90 border border-slate-700/70 text-slate-300">
            LAT <span className="text-emerald-400">{lat.toFixed(4)}</span>
          </span>
          <span className="px-2 py-0.5 rounded-md bg-slate-800/90 border border-slate-700/70 text-slate-300">
            LNG <span className="text-emerald-400">{lng.toFixed(4)}</span>
          </span>
        </div>
      </div>

      {/* Map Viewport */}
      <div className="flex-1 min-h-[240px] relative">
        <div ref={mapContainerRef} className="w-full h-full" aria-label="3D open-source tactical map" />
        {mapError && (
          <div className="absolute inset-0 flex items-center justify-center bg-[#0b0f17]/90 text-slate-300 text-xs font-mono">
            Map tiles unavailable. Check network connection and retry.
          </div>
        )}
      </div>
    </div>
  );
}
