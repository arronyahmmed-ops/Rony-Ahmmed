import React, { useState } from 'react';
import { MapPin, Navigation, Compass, Layers, ShieldCheck, Battery, AlertTriangle } from 'lucide-react';
import { StaffMember, GeofenceZone, GPSPoint } from '../types';
import { haversineDistance } from '../utils/geoUtils';

interface MapViewProps {
  staffMembers?: StaffMember[];
  zones?: GeofenceZone[];
  activeStaffId?: string;
  userCoords?: GPSPoint | null;
  breadcrumbTrail?: GPSPoint[];
  selectedZoneId?: string;
  onSelectStaff?: (staff: StaffMember) => void;
  onMapClick?: (lat: number, lng: number) => void;
  height?: string;
}

export const MapView: React.FC<MapViewProps> = ({
  staffMembers = [],
  zones = [],
  activeStaffId,
  userCoords,
  breadcrumbTrail = [],
  onSelectStaff,
  onMapClick,
  height = '480px'
}) => {
  const [zoomLevel, setZoomLevel] = useState<number>(14);
  const [mapMode, setMapMode] = useState<'streets' | 'satellite' | 'radar'>('streets');
  const [hoveredStaff, setHoveredStaff] = useState<StaffMember | null>(null);

  // Reference center point for canvas coordinates projection (San Francisco default)
  const centerLat = userCoords?.lat || zones[0]?.lat || 37.7749;
  const centerLng = userCoords?.lng || zones[0]?.lng || -122.4194;

  // Scale pixels per degree (~111km per lat degree)
  // At zoom 14, 1 km is roughly 70px
  const scale = Math.pow(2, zoomLevel) * 0.08;

  // Converts GPS (lat, lng) to SVG pixel coordinates relative to center
  const projectCoords = (lat: number, lng: number) => {
    const dx = (lng - centerLng) * 111000 * Math.cos((centerLat * Math.PI) / 180); // meters east
    const dy = (centerLat - lat) * 111000; // meters south

    // Center in a 800x600 SVG frame
    const x = 400 + dx * (scale / 100);
    const y = 300 + dy * (scale / 100);
    return { x, y };
  };

  const handleSvgClick = (e: React.MouseEvent<SVGSVGElement>) => {
    if (!onMapClick) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const clickX = e.clientX - rect.left;
    const clickY = e.clientY - rect.top;

    // Convert pixel back to lat/lng
    const dxMeters = (clickX - 400) / (scale / 100);
    const dyMeters = (clickY - 300) / (scale / 100);

    const targetLat = centerLat - dyMeters / 111000;
    const targetLng = centerLng + dxMeters / (111000 * Math.cos((centerLat * Math.PI) / 180));

    onMapClick(targetLat, targetLng);
  };

  return (
    <div
      className="relative w-full rounded-2xl overflow-hidden border border-slate-200 shadow-sm bg-slate-900 text-slate-100 flex flex-col"
      style={{ height }}
    >
      {/* Top Map Toolbar */}
      <div className="absolute top-3 left-3 right-3 z-10 flex items-center justify-between pointer-events-none">
        <div className="flex items-center gap-2 bg-slate-900/90 backdrop-blur-md px-3 py-1.5 rounded-xl border border-slate-700/60 shadow-lg pointer-events-auto">
          <Compass className="w-4 h-4 text-emerald-400 animate-spin-slow" />
          <span className="text-xs font-semibold tracking-wide text-slate-200">
            GPS Live Monitor ({staffMembers.filter(s => s.status === 'checked_in').length} Active)
          </span>
        </div>

        <div className="flex items-center gap-1.5 bg-slate-900/90 backdrop-blur-md p-1 rounded-xl border border-slate-700/60 shadow-lg pointer-events-auto">
          <button
            onClick={() => setMapMode('streets')}
            className={`px-2.5 py-1 text-xs font-medium rounded-lg transition-all ${
              mapMode === 'streets'
                ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            Vector
          </button>
          <button
            onClick={() => setMapMode('satellite')}
            className={`px-2.5 py-1 text-xs font-medium rounded-lg transition-all ${
              mapMode === 'satellite'
                ? 'bg-blue-500/20 text-blue-300 border border-blue-500/40'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            Satellite
          </button>
          <button
            onClick={() => setMapMode('radar')}
            className={`px-2.5 py-1 text-xs font-medium rounded-lg transition-all ${
              mapMode === 'radar'
                ? 'bg-amber-500/20 text-amber-300 border border-amber-500/40'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            Radar
          </button>
        </div>
      </div>

      {/* SVG Canvas Map */}
      <div className="relative w-full h-full bg-slate-950 overflow-hidden cursor-crosshair">
        <svg
          className="w-full h-full"
          viewBox="0 0 800 600"
          preserveAspectRatio="xMidYMid slice"
          onClick={handleSvgClick}
        >
          <defs>
            {/* Grid pattern for high tech dark mode map */}
            <pattern id="grid" width="40" height="40" patternUnits="userSpaceOnUse">
              <path
                d="M 40 0 L 0 0 0 40"
                fill="none"
                stroke={mapMode === 'satellite' ? '#1e293b' : '#334155'}
                strokeWidth="0.5"
                strokeDasharray={mapMode === 'radar' ? '2,2' : 'none'}
              />
            </pattern>

            <radialGradient id="radarSweep" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="rgba(16, 185, 129, 0.15)" />
              <stop offset="100%" stopColor="rgba(16, 185, 129, 0.0)" />
            </radialGradient>
          </defs>

          {/* Map Base Grid */}
          <rect width="100%" height="100%" fill={mapMode === 'satellite' ? '#0f172a' : '#090d16'} />
          <rect width="100%" height="100%" fill="url(#grid)" opacity="0.6" />

          {/* Radar Sweep Effect if Radar mode */}
          {mapMode === 'radar' && (
            <circle cx="400" cy="300" r="280" fill="url(#radarSweep)" className="animate-pulse" />
          )}

          {/* Concentric Distance Rings */}
          <circle cx="400" cy="300" r="100" fill="none" stroke="#334155" strokeWidth="0.5" strokeDasharray="4,4" />
          <circle cx="400" cy="300" r="200" fill="none" stroke="#334155" strokeWidth="0.5" strokeDasharray="4,4" />

          {/* Render Geofence Zones */}
          {zones.map((zone) => {
            const { x, y } = projectCoords(zone.lat, zone.lng);
            const radiusPx = (zone.radiusMeters * scale) / 100;
            const isHQ = zone.id === 'zone-hq';

            return (
              <g key={zone.id} className="transition-all duration-300">
                {/* Zone Area Fill */}
                <circle
                  cx={x}
                  cy={y}
                  r={Math.max(12, radiusPx)}
                  fill={zone.color || '#3b82f6'}
                  fillOpacity="0.12"
                  stroke={zone.color || '#3b82f6'}
                  strokeWidth="1.5"
                  strokeDasharray={zone.isActive ? 'none' : '3,3'}
                />

                {/* Pulse ring for active zone */}
                <circle
                  cx={x}
                  cy={y}
                  r={Math.max(12, radiusPx)}
                  fill="none"
                  stroke={zone.color || '#3b82f6'}
                  strokeWidth="0.8"
                  opacity="0.4"
                  className="animate-ping"
                  style={{ animationDuration: '4s' }}
                />

                {/* Zone Label */}
                <foreignObject x={x - 80} y={y - Math.max(12, radiusPx) - 22} width="160" height="20">
                  <div className="flex items-center justify-center">
                    <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-slate-900/90 text-slate-200 border border-slate-700/80 shadow-sm truncate max-w-full">
                      📍 {zone.name} ({zone.radiusMeters}m)
                    </span>
                  </div>
                </foreignObject>
              </g>
            );
          })}

          {/* Render Breadcrumbs Trail */}
          {breadcrumbTrail.length > 1 && (
            <polyline
              points={breadcrumbTrail
                .map((pt) => {
                  const { x, y } = projectCoords(pt.lat, pt.lng);
                  return `${x},${y}`;
                })
                .join(' ')}
              fill="none"
              stroke="#10b981"
              strokeWidth="2.5"
              strokeDasharray="4,2"
              strokeLinecap="round"
            />
          )}

          {/* Render User Current GPS Position (if active user) */}
          {userCoords && (
            <g className="transition-all duration-500">
              {(() => {
                const { x, y } = projectCoords(userCoords.lat, userCoords.lng);
                return (
                  <>
                    {/* GPS Accuracy Circle */}
                    <circle
                      cx={x}
                      cy={y}
                      r={Math.max(8, (userCoords.accuracy || 15) * (scale / 100))}
                      fill="#10b981"
                      fillOpacity="0.2"
                      stroke="#10b981"
                      strokeWidth="1"
                    />
                    <circle cx={x} cy={y} r="7" fill="#10b981" stroke="#ffffff" strokeWidth="2" />
                    <circle cx={x} cy={y} r="14" fill="none" stroke="#10b981" strokeWidth="1.5" className="animate-ping" />
                  </>
                );
              })()}
            </g>
          )}

          {/* Render Staff Markers */}
          {staffMembers.map((staff) => {
            if (!staff.currentCoords) return null;
            const { x, y } = projectCoords(staff.currentCoords.lat, staff.currentCoords.lng);
            const isSelected = activeStaffId === staff.id;
            const isCheckedIn = staff.status === 'checked_in';

            return (
              <g
                key={staff.id}
                transform={`translate(${x}, ${y})`}
                className="cursor-pointer group"
                onClick={(e) => {
                  e.stopPropagation();
                  onSelectStaff?.(staff);
                }}
                onMouseEnter={() => setHoveredStaff(staff)}
                onMouseLeave={() => setHoveredStaff(null)}
              >
                {/* Staff Selection Ring */}
                {isSelected && (
                  <circle cx="0" cy="0" r="22" fill="none" stroke="#f59e0b" strokeWidth="2" className="animate-pulse" />
                )}

                {/* Status Glow */}
                <circle
                  cx="0"
                  cy="0"
                  r="16"
                  fill={isCheckedIn ? '#10b981' : '#64748b'}
                  fillOpacity="0.2"
                />

                {/* Avatar / Marker Pin */}
                <circle
                  cx="0"
                  cy="0"
                  r="13"
                  fill={isCheckedIn ? '#0f172a' : '#1e293b'}
                  stroke={isCheckedIn ? '#10b981' : '#64748b'}
                  strokeWidth="2"
                />

                {/* Staff Initial / Photo */}
                <text
                  x="0"
                  y="4"
                  textAnchor="middle"
                  fill="#f8fafc"
                  fontSize="11"
                  fontWeight="bold"
                  className="select-none"
                >
                  {staff.name.charAt(0)}
                </text>

                {/* Live Status Indicator Dot */}
                <circle
                  cx="9"
                  cy="-9"
                  r="4"
                  fill={isCheckedIn ? '#10b981' : '#ef4444'}
                  stroke="#0f172a"
                  strokeWidth="1.5"
                />

                {/* Permanent Name Tag */}
                <foreignObject x="-50" y="16" width="100" height="24">
                  <div className="flex items-center justify-center">
                    <span
                      className={`text-[10px] font-semibold px-2 py-0.5 rounded-full border shadow-md whitespace-nowrap ${
                        isSelected
                          ? 'bg-amber-500 text-slate-950 font-bold border-amber-300'
                          : isCheckedIn
                          ? 'bg-slate-900/90 text-emerald-300 border-emerald-500/50'
                          : 'bg-slate-900/90 text-slate-400 border-slate-700'
                      }`}
                    >
                      {staff.name}
                    </span>
                  </div>
                </foreignObject>
              </g>
            );
          })}
        </svg>

        {/* Hovered Staff Popup Info Box */}
        {hoveredStaff && hoveredStaff.currentCoords && (
          <div className="absolute bottom-16 left-4 bg-slate-900/95 backdrop-blur-md p-3 rounded-xl border border-slate-700 shadow-xl z-20 max-w-xs text-xs">
            <div className="flex items-center gap-2 mb-1">
              <img
                src={hoveredStaff.avatarUrl}
                alt={hoveredStaff.name}
                className="w-8 h-8 rounded-full object-cover border border-slate-600"
              />
              <div>
                <p className="font-bold text-slate-100">{hoveredStaff.name}</p>
                <p className="text-[10px] text-slate-400">{hoveredStaff.department}</p>
              </div>
            </div>
            <div className="mt-2 pt-2 border-t border-slate-800 space-y-1 text-[11px]">
              <p className="flex justify-between text-slate-300">
                <span>Status:</span>
                <span
                  className={`font-semibold ${
                    hoveredStaff.status === 'checked_in' ? 'text-emerald-400' : 'text-slate-400'
                  }`}
                >
                  {hoveredStaff.status === 'checked_in' ? 'Checked In' : 'Checked Out'}
                </span>
              </p>
              <p className="flex justify-between text-slate-300">
                <span>Location:</span>
                <span className="text-slate-200 font-mono text-[10px]">
                  {hoveredStaff.currentCoords.lat.toFixed(4)}, {hoveredStaff.currentCoords.lng.toFixed(4)}
                </span>
              </p>
              <p className="text-slate-400 truncate mt-1">📍 {hoveredStaff.currentCoords.address}</p>
            </div>
          </div>
        )}
      </div>

      {/* Bottom Map Controls Bar */}
      <div className="absolute bottom-3 right-3 z-10 flex items-center gap-1.5 bg-slate-900/90 backdrop-blur-md p-1 rounded-xl border border-slate-700/60 shadow-lg">
        <button
          onClick={() => setZoomLevel((z) => Math.min(z + 1, 18))}
          className="w-7 h-7 flex items-center justify-center rounded-lg bg-slate-800 text-slate-200 hover:bg-slate-700 text-sm font-bold"
          title="Zoom In"
        >
          +
        </button>
        <button
          onClick={() => setZoomLevel((z) => Math.max(z - 1, 10))}
          className="w-7 h-7 flex items-center justify-center rounded-lg bg-slate-800 text-slate-200 hover:bg-slate-700 text-sm font-bold"
          title="Zoom Out"
        >
          -
        </button>
        <button
          onClick={() => setZoomLevel(14)}
          className="px-2 h-7 flex items-center justify-center rounded-lg bg-slate-800 text-slate-200 hover:bg-slate-700 text-xs font-medium"
          title="Reset Center"
        >
          Reset
        </button>
      </div>

      {/* Map Legend Footer */}
      <div className="px-4 py-2 bg-slate-900/95 border-t border-slate-800 text-[11px] text-slate-400 flex items-center justify-between gap-2 overflow-x-auto">
        <div className="flex items-center gap-4 whitespace-nowrap">
          <span className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 inline-block animate-pulse"></span> Active Staff
          </span>
          <span className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-slate-500 inline-block"></span> Checked Out
          </span>
          <span className="flex items-center gap-1.5">
            <span className="w-3 h-3 rounded-full border border-blue-500 bg-blue-500/20 inline-block"></span> Geofence Zone
          </span>
          <span className="flex items-center gap-1.5">
            <span className="w-3 h-0.5 bg-emerald-400 border-dashed border-emerald-400 inline-block"></span> GPS Trail
          </span>
        </div>
        <span className="text-[10px] font-mono text-slate-500">
          Center: {centerLat.toFixed(4)}, {centerLng.toFixed(4)}
        </span>
      </div>
    </div>
  );
};
