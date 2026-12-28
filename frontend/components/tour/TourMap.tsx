'use client';

import '@maptiler/sdk/style.css';
import type { Map as TourMapInstance } from '@maptiler/sdk';
import { useEffect, useRef } from 'react';
import type { TourLocation } from '@/lib/types';

const API_KEY = process.env.NEXT_PUBLIC_MAPTILER_KEY;

const PIN_COLORS = {
  outerColor: '#3fb1ce',
  innerColor: '#3fb1ce',
  contentColor: '#ffffff',
};

/** Text only, so a stop's description is never treated as HTML. */
function popupContent({ description, day }: TourLocation): HTMLElement {
  const content = document.createElement('div');
  const title = document.createElement('h3');
  title.textContent = description ?? '';
  const subtitle = document.createElement('p');
  subtitle.textContent = `Day ${day}`;
  content.append(title, subtitle);
  return content;
}

export default function TourMap({ locations }: { locations: TourLocation[] }) {
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const container = containerRef.current;
    if (!container || !API_KEY || locations.length === 0) return;

    let map: TourMapInstance | undefined;
    let cancelled = false;

    // Loaded on demand: the map library is large and only works in the browser.
    const showMap = async () => {
      const [sdk] = await Promise.all([
        import('@maptiler/sdk'),
        import('@maptiler/sdk/next-worker'),
      ]);
      if (cancelled) return;

      const bounds = new sdk.LngLatBounds();
      for (const { coordinates } of locations) bounds.extend(coordinates);

      sdk.config.apiKey = API_KEY;
      map = new sdk.Map({
        container,
        style: sdk.MapStyle.STREETS,
        ...(locations.length > 1
          ? {
              bounds,
              fitBoundsOptions: {
                padding: Math.min(200, container.clientWidth / 4),
              },
            }
          : { center: locations[0].coordinates, zoom: 5 }),
      });

      for (const location of locations) {
        const popup = new sdk.Popup().setDOMContent(popupContent(location));
        map.addMarker(
          new sdk.Marker(PIN_COLORS)
            .setLngLat(location.coordinates)
            .setPopup(popup),
        );
      }
    };

    showMap().catch((error: unknown) => {
      console.error('Could not load the map:', error);
    });

    return () => {
      cancelled = true;
      map?.remove();
    };
  }, [locations]);

  return <div id="map" ref={containerRef} />;
}
