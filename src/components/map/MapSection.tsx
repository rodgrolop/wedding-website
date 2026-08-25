import { useEffect, useRef, useState } from "react";
import type { CSSProperties } from "react";
import {
  APIProvider,
  InfoWindow,
  Map,
  Marker,
  useMap,
  useMapsLibrary,
} from "@vis.gl/react-google-maps";
import { darkMapStyle } from "./mapStyle";
import { VENUES, directionsUrl } from "../../data/venues";
import type { Venue } from "../../data/venues";
import { MONO_FONT } from "../../sharedStyles";
import SideWordSection from "../common/SideWordSection";

// Hardcoded on purpose: the key is restricted by HTTP referrer to the site's
// published URL, so exposing it in the client bundle is acceptable here.
const API_KEY = "AIzaSyAH9qHznnHqtZFsuABaSd12uj8NTMxPWb8";

// fallback camera; the map auto-fits to the markers on load (see VenueMarkers).
const DEFAULT_CENTER = { lat: 37.767, lng: -3.87 };
const DEFAULT_ZOOM = 11;

type LatLng = google.maps.LatLngLiteral;

// Geocodes the venues (with a localStorage cache), renders their markers and an
// InfoWindow pop-up, and fits the map to all of them.
const VenueMarkers = ({ venues }: { venues: Venue[] }) => {
  const map = useMap();
  const geocodingLib = useMapsLibrary("geocoding");
  const routesLib = useMapsLibrary("routes");
  const rendererRef = useRef<google.maps.DirectionsRenderer | null>(null);
  const [positions, setPositions] = useState<Record<string, LatLng>>({});
  const [selected, setSelected] = useState<string | null>(null);

  // geocode each address once (cached across visits)
  useEffect(() => {
    if (!geocodingLib) return;
    const geocoder = new geocodingLib.Geocoder();
    let cancelled = false;

    (async () => {
      const resolved: Record<string, LatLng> = {};
      for (const v of venues) {
        const cacheKey = `geo:${v.address}`;
        const cached = localStorage.getItem(cacheKey);
        if (cached) {
          resolved[v.key] = JSON.parse(cached) as LatLng;
          continue;
        }
        try {
          const { results } = await geocoder.geocode({ address: v.address });
          const loc = results[0]?.geometry.location;
          if (loc) {
            const pos = { lat: loc.lat(), lng: loc.lng() };
            resolved[v.key] = pos;
            localStorage.setItem(cacheKey, JSON.stringify(pos));
          }
        } catch (err) {
          console.warn("Geocoding failed for", v.address, err);
        }
      }
      if (!cancelled) setPositions(resolved);
    })();

    return () => {
      cancelled = true;
    };
  }, [geocodingLib, venues]);

  // fit the viewport to all resolved markers
  useEffect(() => {
    const points = Object.values(positions);
    if (!map || points.length === 0) return;
    const bounds = new google.maps.LatLngBounds();
    points.forEach((p) => bounds.extend(p));
    map.fitBounds(bounds, 64);
  }, [map, positions]);

  // draw the driving route through the venues (computed once per load; not
  // persisted, per Google Maps ToS). preserveViewport keeps our fitBounds.
  useEffect(() => {
    if (!map || !routesLib) return;
    const ordered = venues
      .map((v) => positions[v.key])
      .filter((p): p is LatLng => Boolean(p));
    if (ordered.length < 2) return;

    const service = new routesLib.DirectionsService();
    if (!rendererRef.current) {
      rendererRef.current = new routesLib.DirectionsRenderer({
        map,
        suppressMarkers: true,
        preserveViewport: true,
        polylineOptions: {
          strokeColor: "#ffffff",
          strokeOpacity: 0.9,
          strokeWeight: 4,
        },
      });
    }

    const origin = ordered[0];
    const destination = ordered[ordered.length - 1];
    const waypoints = ordered
      .slice(1, -1)
      .map((location) => ({ location, stopover: true }));

    service
      .route({
        origin,
        destination,
        waypoints,
        travelMode: google.maps.TravelMode.DRIVING,
      })
      .then((res) => rendererRef.current?.setDirections(res))
      .catch((err) => console.warn("Directions failed", err));

    const renderer = rendererRef.current;
    return () => {
      renderer?.setMap(null);
      rendererRef.current = null;
    };
  }, [map, routesLib, positions, venues]);

  const selectedVenue = venues.find((v) => v.key === selected);

  return (
    <>
      {venues.map((v) =>
        positions[v.key] ? (
          <Marker
            key={v.key}
            position={positions[v.key]}
            title={v.name}
            onClick={() => setSelected(v.key)}
          />
        ) : null,
      )}
      {selectedVenue && positions[selectedVenue.key] && (
        <InfoWindow
          position={positions[selectedVenue.key]}
          onCloseClick={() => setSelected(null)}
        >
          <div style={styles.infoWindow}>
            {selectedVenue.time && (
              <div>
                <strong>Hora: </strong>
                {selectedVenue.time}
              </div>
            )}
            <strong>{selectedVenue.name}</strong>
            <div style={styles.infoAddress}>{selectedVenue.address}</div>
            {selectedVenue.description && (
              <p style={styles.infoText}>{selectedVenue.description}</p>
            )}
            {selectedVenue.phone && (
              <a
                style={styles.infoLink}
                href={`tel:${selectedVenue.phone.replace(/\s+/g, "")}`}
              >
                {selectedVenue.phone}
              </a>
            )}
            {selectedVenue.website && (
              <a
                style={styles.infoLink}
                href={selectedVenue.website}
                target="_blank"
                rel="noreferrer"
              >
                Web
              </a>
            )}
            <a
              style={styles.infoLink}
              href={directionsUrl(selectedVenue.address)}
              target="_blank"
              rel="noreferrer"
            >
              Cómo llegar
            </a>
          </div>
        </InfoWindow>
      )}
    </>
  );
};

// the vertical word shown on the left. change freely -> everything (section
// height, map left offset) is measured from it at runtime.
const SIDE_WORD = "TRANSPORTE";

// Map section with the vertical "TRANSPORTE" word pinned to the screen's left.
const MapSection = () => (
  <SideWordSection
    word={SIDE_WORD}
    side="left"
    contentStyle={styles.mapArea}
    mobileContentStyle={styles.mapArea}
  >
    <APIProvider apiKey={API_KEY}>
      <Map
        defaultCenter={DEFAULT_CENTER}
        defaultZoom={DEFAULT_ZOOM}
        gestureHandling="cooperative"
        disableDefaultUI={false}
        styles={darkMapStyle}
        style={styles.map}
      >
        <VenueMarkers venues={VENUES} />
      </Map>
    </APIProvider>
  </SideWordSection>
);

const styles: Record<string, CSSProperties> = {
  mapArea: {
    backgroundColor: "black",
  },
  map: {
    width: "100%",
    height: "100%",
  },
  infoWindow: {
    color: "#000",
    fontFamily: MONO_FONT,
    fontSize: "0.85rem",
    lineHeight: 1.4,
    maxWidth: "240px",
    display: "flex",
    flexDirection: "column",
    gap: "0.25rem",
  },
  infoAddress: {
    color: "#444",
  },
  infoText: {
    margin: 0,
    color: "#222",
  },
  infoLink: {
    color: "#1a73e8",
    textDecoration: "none",
    fontWeight: 700,
  },
};

export default MapSection;
