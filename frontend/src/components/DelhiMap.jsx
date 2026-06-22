import React, { useState, useEffect } from 'react';
import { MapContainer, TileLayer, CircleMarker, Popup } from 'react-leaflet';
import { useApp } from '../context/AppContext';
import { MapPin, Info, ArrowUpRight } from 'lucide-react';

const DISTRICT_COORDS = [
  { name: "New Delhi", lat: 28.6139, lng: 77.2090 },
  { name: "Central Delhi", lat: 28.6514, lng: 77.1907 },
  { name: "South Delhi", lat: 28.5683, lng: 77.2435 },
  { name: "South West Delhi", lat: 28.5835, lng: 77.0718 },
  { name: "West Delhi", lat: 28.6315, lng: 77.1235 },
  { name: "North West Delhi", lat: 28.7183, lng: 77.1218 },
  { name: "North Delhi", lat: 28.6948, lng: 77.1950 },
  { name: "North East Delhi", lat: 28.7000, lng: 77.2600 },
  { name: "East Delhi", lat: 28.6300, lng: 77.2800 },
  { name: "Shahdara", lat: 28.6738, lng: 77.2911 },
  { name: "South East Delhi", lat: 28.5400, lng: 77.2600 }
];

export default function DelhiMap() {
  const { stats } = useApp();
  const [selectedDistrict, setSelectedDistrict] = useState(null);
  const [mapError, setMapError] = useState(false);

  // Compile list merging coords and state metrics
  const getMapPoints = () => {
    const districtsData = stats?.districts || [];
    
    return DISTRICT_COORDS.map(coord => {
      const liveData = districtsData.find(d => d.name.toLowerCase() === coord.name.toLowerCase()) || {
        complaints: 12,
        resolved: 9,
        escalated: 1,
        resolutionRate: 75
      };
      
      return {
        ...coord,
        complaints: liveData.complaints,
        resolved: liveData.resolved,
        escalated: liveData.escalated,
        resolutionRate: liveData.resolutionRate
      };
    });
  };

  const mapPoints = getMapPoints();

  // Helper to color markers by grievance density
  const getMarkerColor = (count) => {
    if (count > 25) return '#ef4444'; // Red
    if (count > 10) return '#f97316'; // Orange
    return '#3b82f6'; // Blue
  };

  return (
    <div className="w-full h-full relative min-h-[350px] bg-slate-100 dark:bg-slate-950 rounded-2xl overflow-hidden border border-slate-200/50 dark:border-slate-800/80 shadow-inner">
      {!mapError ? (
        <MapContainer
          center={[28.625, 77.20]}
          zoom={11}
          scrollWheelZoom={false}
          className="w-full h-full"
          whenReady={(map) => {
            // Leaflet ready hook
          }}
        >
          <TileLayer
            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
            url="https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png"
          />
          {mapPoints.map((pt, idx) => {
            const size = Math.min(Math.max(pt.complaints * 0.8, 8), 22);
            const color = getMarkerColor(pt.complaints);

            return (
              <CircleMarker
                key={idx}
                center={[pt.lat, pt.lng]}
                radius={size}
                fillColor={color}
                color={color}
                weight={2}
                fillOpacity={0.65}
                eventHandlers={{
                  click: () => {
                    setSelectedDistrict(pt);
                  },
                }}
              >
                <Popup className="custom-leaflet-popup">
                  <div className="p-2 w-48 text-slate-800 dark:text-slate-100">
                    <h4 className="font-extrabold text-sm border-b pb-1 mb-1.5 flex items-center">
                      <MapPin className="w-3.5 h-3.5 mr-1 text-gov-purple" />
                      {pt.name}
                    </h4>
                    <div className="space-y-1 text-xs">
                      <div className="flex justify-between font-semibold">
                        <span>Total Complaints:</span>
                        <span className="text-gov-purple font-bold">{pt.complaints}</span>
                      </div>
                      <div className="flex justify-between">
                        <span>Resolved:</span>
                        <span className="text-green-600 font-bold">{pt.resolved}</span>
                      </div>
                      <div className="flex justify-between">
                        <span>Escalated:</span>
                        <span className="text-red-500 font-bold">{pt.escalated}</span>
                      </div>
                      <div className="flex justify-between pt-1 border-t border-dashed mt-1 font-bold">
                        <span>Resolution Rate:</span>
                        <span className="text-indigo-600 dark:text-indigo-400">{pt.resolutionRate}%</span>
                      </div>
                    </div>
                  </div>
                </Popup>
              </CircleMarker>
            );
          })}
        </MapContainer>
      ) : (
        <div className="absolute inset-0 flex flex-col items-center justify-center p-8 text-center bg-slate-900 text-white">
          <Info className="w-12 h-12 text-gov-orange mb-3" />
          <h3 className="font-bold text-lg">Geospatial Overlay Offline</h3>
          <p className="text-xs text-slate-400 max-w-sm mt-1">Local map scripts failed to resolve. Switched to smart district data panels below.</p>
        </div>
      )}

      {/* Floating Info Overlay panel */}
      <div className="absolute bottom-4 left-4 z-[500] bg-white/90 dark:bg-slate-900/90 backdrop-blur border border-slate-200/60 dark:border-slate-800/80 p-3.5 rounded-xl max-w-[240px] shadow-lg pointer-events-auto">
        <h5 className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-1.5">Map Hotspot Key</h5>
        <div className="space-y-1.5 text-xs font-semibold">
          <div className="flex items-center space-x-2">
            <span className="w-3 h-3 rounded-full bg-red-500/85"></span>
            <span>High Density (&gt; 25)</span>
          </div>
          <div className="flex items-center space-x-2">
            <span className="w-3 h-3 rounded-full bg-orange-500/85"></span>
            <span>Medium Density (10 - 25)</span>
          </div>
          <div className="flex items-center space-x-2">
            <span className="w-3 h-3 rounded-full bg-blue-500/85"></span>
            <span>Low Density (&lt; 10)</span>
          </div>
        </div>
      </div>
    </div>
  );
}
