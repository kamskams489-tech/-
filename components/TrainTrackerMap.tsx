import React, { useEffect, useRef } from 'react';
import L from 'leaflet';
import type { Station, TripLocation } from '../types';

const trainIconSvg = `
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor">
  <path fill-rule="evenodd" d="M11.905 2.014a.75.75 0 01.89 0l4.25 2.5a.75.75 0 01.355.65V15a.75.75 0 01-.75.75h-1.5a.75.75 0 01-.75-.75v-1.5a.75.75 0 00-.75-.75H7.5a.75.75 0 00-.75.75V15a.75.75 0 01-.75-.75H4.5a.75.75 0 01-.75-.75V5.164a.75.75 0 01.356-.65l4.25-2.5a.75.75 0 01.5-.164h3.55a.75.75 0 01.5.164zM10 4.5a.75.75 0 00-.75.75v2a.75.75 0 001.5 0v-2A.75.75 0 0010 4.5zM3.5 17.5a1 1 0 100-2 1 1 0 000 2zM16.5 17.5a1 1 0 100-2 1 1 0 000 2z" clip-rule="evenodd" />
  <path d="M4.5 16a.5.5 0 000 1h11a.5.5 0 000-1H4.5z" />
</svg>`;

const trainIcon = new L.DivIcon({
  html: `<div class="neon-pulse-train">${trainIconSvg}</div>`,
  className: '',
  iconSize: [32, 32],
  iconAnchor: [16, 32],
});

interface TrainTrackerMapProps {
    stations: Station[];
    location?: TripLocation;
    accentColor: string;
}

const TrainTrackerMap: React.FC<TrainTrackerMapProps> = ({ stations, location, accentColor }) => {
    const mapContainerRef = useRef<HTMLDivElement>(null);
    const mapRef = useRef<L.Map | null>(null);
    const trainMarkerRef = useRef<L.Marker | null>(null);

    useEffect(() => {
        if (!mapContainerRef.current || mapRef.current) return;

        const map = L.map(mapContainerRef.current, {
            center: [36.75, 3.05], // Algiers center
            zoom: 11,
            zoomControl: false,
        });
        mapRef.current = map;

        L.tileLayer('https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png', {
            attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors &copy; <a href="https://carto.com/attributions">CARTO</a>',
            subdomains: 'abcd',
            maxZoom: 20
        }).addTo(map);

        const latLngs = stations.map(s => [s.lat, s.lon] as L.LatLngExpression);
        L.polyline(latLngs, { color: accentColor, weight: 3, opacity: 0.7 }).addTo(map);

        stations.forEach(station => {
            L.circleMarker([station.lat, station.lon], {
                radius: 4,
                color: '#fff',
                weight: 1,
                fillColor: accentColor,
                fillOpacity: 0.8
            }).bindTooltip(station.name).addTo(map);
        });

        if (stations.length > 0) {
            const bounds = L.latLngBounds(latLngs);
            map.fitBounds(bounds, { padding: [30, 30] });
        }
        
        return () => {
            if(mapRef.current) {
                mapRef.current.remove();
                mapRef.current = null;
            }
        };
    }, [stations, accentColor]);

    useEffect(() => {
        if (!mapRef.current || !location) return;

        const map = mapRef.current;
        let trainLatLng: L.LatLngExpression | null = null;

        if (location.lat != null && location.lon != null) {
            trainLatLng = [location.lat, location.lon];
        } else {
            const station = stations.find(s => s.name === location.stationName);
            if (station) {
                trainLatLng = [station.lat, station.lon];
            }
        }
        
        if (trainLatLng) {
             if (!trainMarkerRef.current) {
                trainMarkerRef.current = L.marker(trainLatLng, { icon: trainIcon }).addTo(map);
            } else {
                trainMarkerRef.current.setLatLng(trainLatLng);
            }
             map.setView(trainLatLng, map.getZoom() < 14 ? 14 : map.getZoom(), { animate: true, pan: { duration: 1 } });
        }

    }, [location, stations]);

    return <div ref={mapContainerRef} className="h-48 md:h-64 w-full" />;
};

export default TrainTrackerMap;