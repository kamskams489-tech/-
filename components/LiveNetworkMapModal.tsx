import React, { useState, useEffect, useRef } from 'react';
import L from 'leaflet';
import { collection, onSnapshot } from 'firebase/firestore';
import { db } from '../services/firebase';
import { trainLines } from '../services/scheduleData';
import { t, Language } from '../services/i18n';
import type { Station, TripUpdateData, ParticipantData } from '../types';

// Helper to convert time string 'HH:MM' to minutes from midnight
const timeToMinutes = (time: string): number => {
    if (!time) return Infinity;
    const [h, m] = time.split(':').map(Number);
    return h * 60 + m;
};

// Helper for linear interpolation
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

// Helper to calculate bearing between two points
const calculateBearing = (lat1: number, lon1: number, lat2: number, lon2: number) => {
    const dLon = (lon2 - lon1);
    const dLat = (lat2 - lat1);
    const angle = Math.atan2(dLon, dLat);
    return (angle * 180) / Math.PI;
};

// Helper to find the nearest point on a line segment
const nearestPointOnSegment = (p: {lat: number, lon: number}, p1: {lat: number, lon: number}, p2: {lat: number, lon: number}) => {
    const l2 = Math.pow(p1.lat - p2.lat, 2) + Math.pow(p1.lon - p2.lon, 2);
    if (l2 === 0) return p1;
    let t = ((p.lat - p1.lat) * (p2.lat - p1.lat) + (p.lon - p1.lon) * (p2.lon - p1.lon)) / l2;
    t = Math.max(0, Math.min(1, t));
    return {
        lat: p1.lat + t * (p2.lat - p1.lat),
        lon: p1.lon + t * (p2.lon - p1.lon)
    };
};

// Helper to snap a point to the nearest point on a path (multi-segment line)
const snapToPath = (lat: number, lon: number, stations: {lat: number, lon: number}[]) => {
    let minDistance = Infinity;
    let snappedPoint = { lat, lon };
    let finalBearing = 0;

    for (let i = 0; i < stations.length - 1; i++) {
        const p1 = stations[i];
        const p2 = stations[i+1];
        
        const p = nearestPointOnSegment({lat, lon}, p1, p2);
        const dist = L.latLng(lat, lon).distanceTo(L.latLng(p.lat, p.lon));
        
        if (dist < minDistance) {
            minDistance = dist;
            snappedPoint = p;
            finalBearing = calculateBearing(p1.lat, p1.lon, p2.lat, p2.lon);
        }
    }
    return { ...snappedPoint, bearing: finalBearing };
};

const createTrainIcon = (color: string, bearing: number, hasPassengers: boolean, isUserOnBoard: boolean) => {
    const passengerIcon = hasPassengers ? `
        <div class="passenger-indicator ${isUserOnBoard ? 'user-on-board' : ''}">
            <svg viewBox="0 0 24 24" width="12" height="12" fill="currentColor">
                <path d="M12 12c2.21 0 4-1.79 4-4s-1.79-4-4-4-4 1.79-4 4 1.79 4 4 4zm0 2c-2.67 0-8 1.34-8 4v2h16v-2c0-2.66-5.33-4-8-4z"/>
            </svg>
            ${isUserOnBoard ? '<span class="me-tag">ME</span>' : ''}
        </div>
    ` : '';

    return L.divIcon({
        className: 'custom-train-marker',
        html: `
            <div class="train-marker-container">
                ${passengerIcon}
                <div class="train-arrow" style="transform: rotate(${bearing}deg); color: ${color};">
                    <svg viewBox="0 0 24 24" width="22" height="22" fill="currentColor">
                        <path d="M12 2L4.5 20.29l.71.71L12 18l6.79 3 .71-.71z"/>
                    </svg>
                </div>
                <div class="train-dot" style="background-color: ${color};"></div>
            </div>
        `,
        iconSize: [30, 30],
        iconAnchor: [15, 15],
    });
};

interface ActiveTrain {
    id: string;
    lat: number;
    lon: number;
    bearing: number;
    color: string;
    trainNumber: string;
    lineName: string;
    directionName: string;
    isRealTime?: boolean;
    speed?: number;
    passengersCount?: number;
    isUserOnBoard?: boolean;
}

interface LiveNetworkMapModalProps {
    isOpen: boolean;
    onClose: () => void;
    language: Language;
    targetTripIds?: string[];
    participantData?: Record<string, ParticipantData>;
    userId?: string;
    onOpenStationBoard?: (stationName: string) => void;
}

const LiveNetworkMapModal: React.FC<LiveNetworkMapModalProps> = ({ isOpen, onClose, language, targetTripIds = [], participantData = {}, userId, onOpenStationBoard }) => {
    const mapContainerRef = useRef<HTMLDivElement>(null);
    const mapRef = useRef<L.Map | null>(null);
    const trainMarkersRef = useRef<Record<string, L.Marker>>({});
    const labelMarkersRef = useRef<Record<string, L.Marker>>({});
    const [activeTrains, setActiveTrains] = useState<ActiveTrain[]>([]);
    const [realTimeData, setRealTimeData] = useState<Record<string, TripUpdateData>>({});
    const [userLocation, setUserLocation] = useState<[number, number] | null>(null);
    const [isFollowingUser, setIsFollowingUser] = useState(false);
    const userMarkerRef = useRef<L.Marker | null>(null);
    const watchIdRef = useRef<number | null>(null);

    const hasTargets = targetTripIds.length > 0;

    // Fetch real-time data from Firestore
    useEffect(() => {
        if (!isOpen || !db) return;

        const today = new Date().toISOString().split('T')[0];
        const tripsCollection = collection(db, 'trips');
        
        const unsubscribe = onSnapshot(tripsCollection, (snapshot) => {
            const data: Record<string, TripUpdateData> = {};
            snapshot.docs.forEach(doc => {
                const docId = doc.id;
                if (docId.startsWith(today)) {
                    const docData = doc.data() as TripUpdateData;
                    if (docData.location?.lat && docData.location?.lon) {
                        data[docId] = docData;
                    }
                }
            });
            setRealTimeData(data);
        });

        return () => unsubscribe();
    }, [isOpen]);

    useEffect(() => {
        if (!isOpen) {
            if (watchIdRef.current !== null) {
                navigator.geolocation.clearWatch(watchIdRef.current);
                watchIdRef.current = null;
            }
            return;
        }

        if ("geolocation" in navigator) {
            watchIdRef.current = navigator.geolocation.watchPosition(
                (position) => {
                    const { latitude, longitude } = position.coords;
                    setUserLocation([latitude, longitude]);
                    
                    if (isFollowingUser && mapRef.current) {
                        mapRef.current.setView([latitude, longitude], 13);
                    }
                },
                (error) => {
                    console.error("Geolocation error:", error);
                },
                { enableHighAccuracy: true, timeout: 10000, maximumAge: 0 }
            );
        }

        return () => {
            if (watchIdRef.current !== null) {
                navigator.geolocation.clearWatch(watchIdRef.current);
                watchIdRef.current = null;
            }
        };
    }, [isOpen, isFollowingUser]);

    useEffect(() => {
        if (!mapRef.current || !userLocation) return;
        const map = mapRef.current;

        const userIcon = L.divIcon({
            className: 'user-location-marker',
            html: `
                <div class="user-marker-container">
                    <div class="user-pulse"></div>
                    <div class="user-dot"></div>
                </div>
            `,
            iconSize: [24, 24],
            iconAnchor: [12, 12],
        });

        if (userMarkerRef.current) {
            userMarkerRef.current.setLatLng(userLocation);
        } else {
            userMarkerRef.current = L.marker(userLocation, { icon: userIcon, zIndexOffset: 1000 }).addTo(map);
        }
    }, [userLocation]);

    const calculatePositions = () => {
        const now = new Date();
        const nowInMinutes = now.getHours() * 60 + now.getMinutes();
        const today = new Date().toISOString().split('T')[0];
        const newActiveTrains: ActiveTrain[] = [];

        trainLines.forEach(line => {
            line.directions.forEach(direction => {
                direction.trips.forEach(trip => {
                    const firstNonNullTimeIndex = trip.times.findIndex(t => t !== null);
                    if (firstNonNullTimeIndex === -1) return;

                    let lastNonNullTimeIndex = -1;
                    for(let i = trip.times.length -1; i >= 0; i--) {
                        if(trip.times[i] !== null) {
                            lastNonNullTimeIndex = i;
                            break;
                        }
                    }

                    if (lastNonNullTimeIndex === -1) return;

                    const tripStartMinutes = timeToMinutes(trip.times[firstNonNullTimeIndex]!);
                    let tripEndMinutes = timeToMinutes(trip.times[lastNonNullTimeIndex]!);
                    if (tripEndMinutes < tripStartMinutes) tripEndMinutes += 1440;

                    const tripIdShort = `${line.name}-${trip.trainNumber}-${trip.departureTime}`;
                    const datedTripId = `${today}-${tripIdShort}`;

                    const isTarget = targetTripIds.includes(tripIdShort);
                    
                    // IF we have targets, strictly stay on those journeys
                    if (hasTargets && !isTarget) return;

                    // CHECK IF WE HAVE REAL-TIME DATA
                    const rt = realTimeData[datedTripId];
                    const color = isTarget ? '#ef4444' : '#22c55e'; // Red if target, green otherwise

                    if (rt && rt.location) {
                        const ts = rt.location.timestamp as unknown as { toDate?: () => Date };
                        const reportTime = rt.location.timestamp instanceof Date 
                            ? rt.location.timestamp 
                            : ts?.toDate 
                                ? ts.toDate() 
                                : new Date(rt.location.timestamp as unknown as string);
                        
                        const diffMinutes = (now.getTime() - reportTime.getTime()) / (1000 * 60);
                        
                        // Only show real-time reports from the last 10 minutes
                        if (diffMinutes < 10) {
                            // SNAP TO PATH
                            const snapped = snapToPath(rt.location.lat, rt.location.lon, direction.stations);
                            
                            newActiveTrains.push({
                                id: datedTripId,
                                lat: snapped.lat,
                                lon: snapped.lon,
                                bearing: snapped.bearing || rt.location.bearing || 0,
                                color: color,
                                trainNumber: trip.trainNumber,
                                lineName: line.name,
                                directionName: direction.name,
                                isRealTime: true
                            });
                            return; // Skip interpolation for this train
                        }
                    }

                    if (nowInMinutes >= tripStartMinutes && nowInMinutes <= tripEndMinutes) {
                        let lastStationIndex = -1;
                        let nextStationIndex = -1;

                        for (let i = 0; i < trip.times.length; i++) {
                            const stationTimeStr = trip.times[i];
                            if (stationTimeStr) {
                                let stationTimeMins = timeToMinutes(stationTimeStr);
                                if (stationTimeMins < tripStartMinutes) stationTimeMins += 1440;

                                if (stationTimeMins <= nowInMinutes) {
                                    lastStationIndex = i;
                                } else {
                                    nextStationIndex = i;
                                    break;
                                }
                            }
                        }

                        if (lastStationIndex !== -1 && nextStationIndex !== -1 && trip.times[lastStationIndex] && trip.times[nextStationIndex]) {
                            const lastStation = direction.stations[lastStationIndex];
                            const nextStation = direction.stations[nextStationIndex];
                            
                            const lastStationTime = timeToMinutes(trip.times[lastStationIndex]!);
                            let nextStationTime = timeToMinutes(trip.times[nextStationIndex]!);

                            if (nextStationTime < lastStationTime) nextStationTime += 1440;
                            
                            const segmentDuration = nextStationTime - lastStationTime;
                            let timeIntoSegment = nowInMinutes - lastStationTime;
                            if (timeIntoSegment < 0) timeIntoSegment += 1440;


                            if (segmentDuration > 0) {
                                const progress = Math.min(1, Math.max(0, timeIntoSegment / segmentDuration));
                                const lat = lerp(lastStation.lat, nextStation.lat, progress);
                                const lon = lerp(lastStation.lon, nextStation.lon, progress);

                                const bearing = calculateBearing(lastStation.lat, lastStation.lon, nextStation.lat, nextStation.lon);
                                
                // Calculate speed based on distance and time
                                const distanceKm = segmentDuration > 0 ? (L.latLng(lastStation.lat, lastStation.lon).distanceTo(L.latLng(nextStation.lat, nextStation.lon)) / 1000) : 0;
                                const speedKmh = segmentDuration > 0 ? (distanceKm / (segmentDuration / 60)) : 0;

                                // Get passenger info
                                const pData = participantData[datedTripId];
                                const passengersCount = pData?.passengers ? Object.keys(pData.passengers).length : 0;
                                const isUserOnBoard = userId && pData?.passengers && userId in pData.passengers;
                                
                                newActiveTrains.push({
                                    id: datedTripId,
                                    lat,
                                    lon,
                                    bearing,
                                    color,
                                    trainNumber: trip.trainNumber,
                                    lineName: line.name,
                                    directionName: direction.name,
                                    isRealTime: false,
                                    speed: Math.round(speedKmh * 0.8), // Slightly reduced for realism
                                    passengersCount,
                                    isUserOnBoard: !!isUserOnBoard
                                });
                            }
                        }
                    }
                });
            });
        });

        setActiveTrains(newActiveTrains);
    };


    useEffect(() => {
        if (!isOpen) return;

        calculatePositions();
        const intervalId = setInterval(calculatePositions, 1000); // Update every 1 second for smooth movement

        return () => clearInterval(intervalId);
    }, [isOpen, realTimeData, participantData]);

    useEffect(() => {
        if (!isOpen || !mapContainerRef.current || mapRef.current) return;

        const map = L.map(mapContainerRef.current, {
            center: [36.75, 3.05],
            zoom: 11,
            zoomControl: true,
        });
        mapRef.current = map;

        L.tileLayer('https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png', {
            attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors &copy; <a href="https://carto.com/attributions">CARTO</a>',
            subdomains: 'abcd',
            maxZoom: 20
        }).addTo(map);

        map.on('dragstart', () => setIsFollowingUser(false));

        // Define global handler for popup buttons
        (window as Window & { openStationBoard?: (name: string) => void }).openStationBoard = (name: string) => {
            if (onOpenStationBoard) onOpenStationBoard(name);
        };

        const allStations = new Map<string, Station>();
        trainLines.forEach(line => {
            line.directions.forEach(direction => {
                // Determine if this line/direction is relevant to my journey
                const isRelevant = !hasTargets || direction.trips.some(t => {
                    const tid = `${line.name}-${t.trainNumber}-${t.departureTime}`;
                    return targetTripIds.includes(tid);
                });

                if (!isRelevant) return;

                const latLngs = direction.stations.map(s => {
                    if (!allStations.has(s.name)) allStations.set(s.name, s);
                    return [s.lat, s.lon] as L.LatLngExpression;
                });
                
                // Track visual: Outer casing
                L.polyline(latLngs, { 
                    color: '#000', 
                    weight: 6, 
                    opacity: 0.3 
                }).addTo(map);

                // Rail line
                L.polyline(latLngs, { 
                    color: line.color, 
                    weight: 3, 
                    opacity: 0.8,
                }).addTo(map);

                // Rail "ties" effect using dashArray
                L.polyline(latLngs, {
                    color: '#fff',
                    weight: 4,
                    opacity: 0.2,
                    dashArray: '2, 10'
                }).addTo(map);
            });
        });

            allStations.forEach(station => {
                const marker = L.circleMarker([station.lat, station.lon], {
                    radius: 5, color: '#fff', weight: 1, fillColor: '#3B82F6', fillOpacity: 0.8
                }).addTo(map);

                // Create custom tooltip with "Upcoming" info
                const upcoming = [];
                const now = new Date();
                const nowMins = now.getHours() * 60 + now.getMinutes();

                trainLines.forEach(line => {
                    line.directions.forEach(dir => {
                        const stationIdx = dir.stations.findIndex(s => s.name === station.name);
                        if (stationIdx !== -1) {
                            dir.trips.forEach(trip => {
                                const timeStr = trip.times[stationIdx];
                                if (timeStr) {
                                    const timeMins = timeToMinutes(timeStr);
                                    if (timeMins >= nowMins && timeMins <= nowMins + 120) {
                                        upcoming.push({ lineName: line.name, time: timeStr, train: trip.trainNumber });
                                    }
                                }
                            });
                        }
                    });
                });

                upcoming.sort((a, b) => timeToMinutes(a.time) - timeToMinutes(b.time));
                const scheduleHtml = upcoming.slice(0, 3).map(u => 
                    `<div class="flex justify-between gap-4 text-xs border-b border-gray-700 py-1">
                        <span class="text-cyan-400">#${u.train}</span>
                        <span class="text-white font-mono">${u.time}</span>
                    </div>`
                ).join('') || `<div class="text-xs text-gray-500">${t('noUpcomingTrips', language) || 'مغادرة قريبا...'}</div>`;

                marker.bindPopup(`
                    <div class="p-1 min-w-[200px]">
                        <h4 class="text-sm font-bold text-blue-400 mb-2">${station.name}</h4>
                        <div class="text-[10px] text-gray-400 uppercase mb-1">${t('upcomingTrips', language) || 'الرحلات القادمة'}</div>
                        <div class="space-y-1 mb-3">
                            ${scheduleHtml}
                        </div>
                        <button 
                            class="w-full bg-cyan-600/20 hover:bg-cyan-600/40 text-cyan-400 text-[10px] font-bold py-1.5 rounded border border-cyan-500/30 transition-all uppercase tracking-wider"
                            onclick="window.openStationBoard('${station.name}')"
                        >
                            ${t('viewStationBoard', language) || 'عرض لوحة المحطة'}
                        </button>
                    </div>
                `, { className: 'dark-popup' });
                
                marker.bindTooltip(station.name);
            });

        return () => {
            if (mapRef.current) {
                mapRef.current.remove();
                mapRef.current = null;
                trainMarkersRef.current = {};
                labelMarkersRef.current = {};
            }
        };
    }, [isOpen]);

    useEffect(() => {
        if (isOpen && activeTrains.length > 0 && mapRef.current) {
            const bounds = L.latLngBounds(activeTrains.map(t => [t.lat, t.lon]));
            if (hasTargets) {
                 mapRef.current.fitBounds(bounds, { padding: [100, 100], maxZoom: 13 });
            }
        }
    }, [isOpen, hasTargets && activeTrains.length > 0]);

    useEffect(() => {
        if (!mapRef.current) return;
        const map = mapRef.current;
        const currentMarkers = trainMarkersRef.current;
        const currentLabels = labelMarkersRef.current;

        const activeTrainIds = new Set(activeTrains.map(t => t.id));

        Object.keys(currentMarkers).forEach(trainId => {
            if (!activeTrainIds.has(trainId)) {
                map.removeLayer(currentMarkers[trainId]);
                delete currentMarkers[trainId];
                if (currentLabels[trainId]) {
                    map.removeLayer(currentLabels[trainId]);
                    delete currentLabels[trainId];
                }
            }
        });

        activeTrains.forEach(train => {
            const trainLatLng: L.LatLngExpression = [train.lat, train.lon];
            const hasPassengers = (train.passengersCount || 0) > 0;
            const trainIcon = createTrainIcon(train.color, train.bearing, hasPassengers, !!train.isUserOnBoard);
            const isTarget = targetTripIds.includes(train.id.split('-').slice(1).join('-'));

            const occupancyLevel = train.passengersCount && train.passengersCount > 5 ? 'High' : train.passengersCount && train.passengersCount > 2 ? 'Medium' : 'Low';
            const occupancyColor = occupancyLevel === 'High' ? 'text-red-400' : occupancyLevel === 'Medium' ? 'text-yellow-400' : 'text-green-400';
            const speedInfo = train.speed ? `<span class="text-xs text-gray-400 ml-2">⚡ ${train.speed} km/h</span>` : '';
            const userTag = train.isUserOnBoard ? `<div class="bg-blue-600 text-[10px] text-white px-1.5 py-0.5 rounded font-bold mb-1 w-fit">📍 ${t('iAmHere', language) || 'أنا هنا'}</div>` : '';

            const tooltipHtml = `
                <div class="flex flex-col gap-1">
                    ${userTag}
                    <div class="flex items-center justify-between">
                        <span class="font-bold text-cyan-400">${train.lineName}</span>
                        ${speedInfo}
                    </div>
                    <div class="text-xs text-white"><b>${t('takeTrain', language)} ${train.trainNumber}</b></div>
                    ${train.isRealTime ? '<div class="text-[10px] text-green-400 flex items-center gap-1"><span class="w-1.5 h-1.5 bg-green-500 rounded-full animate-pulse"></span> LIVE REPORT</div>' : ''}
                    <div class="text-[10px] ${occupancyColor}">👥 ${occupancyLevel} Crowd (${train.passengersCount || 0})</div>
                </div>
            `;

            const labelIcon = L.divIcon({
                className: 'train-label-icon',
                html: `<div class="train-label bg-gray-900/90 text-white border border-gray-700 rounded px-1.5 py-0.5 text-[9px] font-bold whitespace-nowrap shadow-lg">${train.directionName}</div>`,
                iconSize: [0, 0],
                iconAnchor: [0, 30] // Positioned above the marker
            });

            if (currentMarkers[train.id]) {
                currentMarkers[train.id].setLatLng(trainLatLng);
                currentMarkers[train.id].setIcon(trainIcon);
                
                if (currentLabels[train.id]) {
                    currentLabels[train.id].setLatLng(trainLatLng);
                    currentLabels[train.id].setIcon(labelIcon);
                }

                const element = currentMarkers[train.id].getElement();
                if (element) {
                    if (isTarget) {
                        element.classList.add('target-pulse');
                        element.classList.remove('rt-pulse');
                    } else if (train.isRealTime) {
                        element.classList.add('rt-pulse');
                        element.classList.remove('target-pulse');
                    } else {
                        element.classList.remove('rt-pulse', 'target-pulse');
                    }
                }
            } else {
                const marker = L.marker(trainLatLng, { icon: trainIcon })
                    .addTo(map)
                    .bindTooltip(tooltipHtml, { html: true, direction: 'top', offset: [0, -10], className: 'train-tooltip' });
                
                const labelMarker = L.marker(trainLatLng, { icon: labelIcon, interactive: false })
                    .addTo(map);

                const element = marker.getElement();
                if (element) {
                    if (isTarget) {
                        element.classList.add('target-pulse');
                    } else if (train.isRealTime) {
                       element.classList.add('rt-pulse');
                    }
                }
                
                currentMarkers[train.id] = marker;
                currentLabels[train.id] = labelMarker;
            }
        });

    }, [activeTrains, language]);

    if (!isOpen) return null;

    return (
        <div className="fixed inset-0 z-50 bg-gray-900/80 backdrop-blur-sm flex items-center justify-center p-0 sm:p-4" onClick={onClose}>
            <style dangerouslySetInnerHTML={{ __html: `
                .user-location-marker {
                    z-index: 2000 !important;
                }
                .user-marker-container {
                    position: relative;
                    width: 24px;
                    height: 24px;
                    display: flex;
                    align-items: center;
                    justify-content: center;
                }
                .user-dot {
                    width: 12px;
                    height: 12px;
                    background: #3b82f6;
                    border: 2px solid white;
                    border-radius: 50%;
                    box-shadow: 0 0 10px rgba(0,0,0,0.5);
                }
                .user-pulse {
                    position: absolute;
                    width: 24px;
                    height: 24px;
                    background: rgba(59, 130, 246, 0.4);
                    border-radius: 50%;
                    animation: user-pulse 2s infinite ease-out;
                }
                @keyframes user-pulse {
                    0% { transform: scale(0.5); opacity: 1; }
                    100% { transform: scale(2.5); opacity: 0; }
                }
                .train-marker-container {
                    display: flex;
                    flex-direction: column;
                    align-items: center;
                    justify-content: center;
                    width: 30px;
                    height: 30px;
                    position: relative;
                }
                .passenger-indicator {
                    position: absolute;
                    top: -8px;
                    right: -8px;
                    width: 18px;
                    height: 18px;
                    background: #10b981;
                    color: white;
                    border-radius: 50%;
                    display: flex;
                    align-items: center;
                    justify-content: center;
                    border: 1.5px solid #1f2937;
                    z-index: 10;
                    box-shadow: 0 2px 4px rgba(0,0,0,0.3);
                }
                .passenger-indicator.user-on-board {
                    background: #3b82f6;
                    width: 24px;
                    height: 24px;
                    border-radius: 4px;
                    top: -12px;
                    right: -12px;
                }
                .me-tag {
                    font-size: 8px;
                    font-weight: bold;
                    margin-left: 2px;
                }
                .train-arrow {
                    transition: transform 1s linear;
                    filter: drop-shadow(0 0 2px rgba(0,0,0,0.5));
                }
                .train-dot {
                    width: 10px;
                    height: 10px;
                    border-radius: 50%;
                    border: 1.5px solid white;
                    margin-top: -8px;
                    box-shadow: 0 0 4px rgba(0,0,0,0.4);
                }
                .rt-pulse {
                    filter: drop-shadow(0 0 8px currentColor);
                    animation: rt-pulse 2s infinite ease-in-out;
                }
                .target-pulse {
                    filter: drop-shadow(0 0 12px #ef4444);
                    animation: target-pulse 1s infinite ease-in-out;
                    z-index: 1000 !important;
                }
                @keyframes rt-pulse {
                    0%, 100% { opacity: 0.8; transform: scale(1); }
                    50% { opacity: 1; transform: scale(1.1); }
                }
                @keyframes target-pulse {
                    0%, 100% { transform: scale(1); filter: drop-shadow(0 0 5px #ef4444); }
                    50% { transform: scale(1.3); filter: drop-shadow(0 0 15px #ef4444); }
                }
                .train-label-icon {
                    z-index: 500 !important;
                }
                .train-label {
                    transform: translateX(-50%);
                    pointer-events: none;
                    text-shadow: 0 1px 2px rgba(0,0,0,0.8);
                }
                .train-tooltip {
                    background: rgba(17, 24, 39, 0.95) !important;
                    border: 1px solid rgba(6, 182, 212, 0.5) !important;
                    color: white !important;
                    border-radius: 8px !important;
                    padding: 8px !important;
                    box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.1), 0 2px 4px -1px rgba(0, 0, 0, 0.06) !important;
                    opacity: 1 !important;
                }
                .dark-popup .leaflet-popup-content-wrapper {
                    background: #1f2937;
                    color: white;
                    border: 1px solid #374151;
                }
                .dark-popup .leaflet-popup-tip {
                    background: #1f2937;
                }
            `}} />
            <div className="bg-gray-800 rounded-none sm:rounded-2xl shadow-2xl w-full h-full sm:max-w-4xl sm:h-[90vh] flex flex-col overflow-hidden border border-cyan-500/50" onClick={e => e.stopPropagation()}>
                <header className="p-4 border-b border-gray-700 flex justify-between items-center flex-shrink-0">
                    <div>
                        <h2 className="text-lg font-bold text-cyan-400">{t('liveNetworkMap', language)}</h2>
                    </div>
                    <div className="flex items-center gap-2">
                        <button 
                            onClick={(e) => {
                                e.stopPropagation();
                                if (activeTrains.length > 0 && mapRef.current) {
                                    const bounds = L.latLngBounds(activeTrains.map(t => [t.lat, t.lon]));
                                    mapRef.current.fitBounds(bounds, { padding: [50, 50] });
                                    setIsFollowingUser(false);
                                }
                            }}
                            className="p-2 bg-gray-700 text-gray-300 hover:bg-gray-600 rounded-full transition-all"
                            title="Center on Journey"
                        >
                            <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                                <circle cx="12" cy="12" r="10"/>
                                <circle cx="12" cy="12" r="3"/>
                            </svg>
                        </button>
                        <button 
                            onClick={(e) => {
                                e.stopPropagation();
                                if (userLocation && mapRef.current) {
                                    mapRef.current.setView(userLocation, 14);
                                    setIsFollowingUser(true);
                                } else if (!userLocation) {
                                    alert("Waiting for GPS...");
                                }
                            }}
                            className={`p-2 rounded-full transition-all ${isFollowingUser ? 'bg-blue-600 text-white animate-pulse shadow-[0_0_10px_rgba(37,99,235,0.6)]' : 'bg-gray-700 text-gray-300 hover:bg-gray-600'}`}
                            title="Follow GPS"
                        >
                            <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                                <polygon points="3 11 22 2 13 21 11 13 3 11"/>
                            </svg>
                        </button>
                        <button onClick={onClose} className="text-gray-400 hover:text-white text-3xl leading-none">&times;</button>
                    </div>
                </header>
                <div ref={mapContainerRef} className="w-full h-full flex-grow bg-gray-900"></div>
            </div>
        </div>
    );
};

export default LiveNetworkMapModal;
