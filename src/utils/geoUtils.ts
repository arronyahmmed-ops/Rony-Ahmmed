import { GPSPoint, GeofenceZone, GeofenceStatus, AttendanceRecord } from '../types';

/**
 * Calculates distance between two GPS points in meters using Haversine formula
 */
export function haversineDistance(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const R = 6371e3; // Earth radius in meters
  const φ1 = (lat1 * Math.PI) / 180;
  const φ2 = (lat2 * Math.PI) / 180;
  const Δφ = ((lat2 - lat1) * Math.PI) / 180;
  const Δλ = ((lon2 - lon1) * Math.PI) / 180;

  const a =
    Math.sin(Δφ / 2) * Math.sin(Δφ / 2) +
    Math.cos(φ1) * Math.cos(φ2) * Math.sin(Δλ / 2) * Math.sin(Δλ / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));

  return Math.round(R * c); // returns meters
}

/**
 * Checks if user's location is within any active geofence zone
 */
export function checkGeofence(
  coords: GPSPoint,
  zones: GeofenceZone[]
): { status: GeofenceStatus; zoneName: string; matchedZone?: GeofenceZone; distanceMeters?: number } {
  if (!coords || typeof coords.lat !== 'number' || typeof coords.lng !== 'number') {
    return { status: 'Pending GPS', zoneName: 'Unknown Location' };
  }

  let closestZone: GeofenceZone | null = null;
  let minDistance = Infinity;

  for (const zone of zones) {
    if (!zone.isActive) continue;
    const dist = haversineDistance(coords.lat, coords.lng, zone.lat, zone.lng);
    if (dist < minDistance) {
      minDistance = dist;
      closestZone = zone;
    }
  }

  if (closestZone && minDistance <= closestZone.radiusMeters) {
    return {
      status: 'On-Site',
      zoneName: closestZone.name,
      matchedZone: closestZone,
      distanceMeters: minDistance,
    };
  } else if (closestZone) {
    // Check if within reasonable remote field boundary (e.g. 5km) or breach
    const status: GeofenceStatus = minDistance <= 5000 ? 'Remote/Field' : 'Geofence Breach';
    return {
      status,
      zoneName: closestZone ? `Out of ${closestZone.name} (${Math.round(minDistance)}m away)` : 'Field / Off-Site',
      matchedZone: closestZone,
      distanceMeters: minDistance,
    };
  }

  return { status: 'Remote/Field', zoneName: 'Remote Field Site' };
}

/**
 * Formats duration in seconds to "Xh Ym" or "HH:MM:SS"
 */
export function formatDuration(seconds: number): string {
  if (isNaN(seconds) || seconds <= 0) return '0m';
  const hrs = Math.floor(seconds / 3600);
  const mins = Math.floor((seconds % 3600) / 60);
  const secs = seconds % 60;

  if (hrs > 0) {
    return `${hrs}h ${mins}m`;
  }
  if (mins > 0) {
    return `${mins}m ${secs}s`;
  }
  return `${secs}s`;
}

/**
 * Formats ISO timestamp to readable time string (e.g. 09:15 AM)
 */
export function formatTime(isoString?: string | null): string {
  if (!isoString) return '--:--';
  try {
    const d = new Date(isoString);
    return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  } catch {
    return '--:--';
  }
}

/**
 * Formats ISO timestamp to readable date string (e.g. Oct 24, 2026)
 */
export function formatDate(isoString?: string | null): string {
  if (!isoString) return '';
  try {
    const d = new Date(isoString);
    return d.toLocaleDateString([], { month: 'short', day: 'numeric', year: 'numeric' });
  } catch {
    return '';
  }
}

/**
 * Calculates hours difference between two ISO dates
 */
export function calculateShiftHours(checkInIso: string, checkOutIso?: string | null): number {
  if (!checkInIso) return 0;
  const start = new Date(checkInIso).getTime();
  const end = checkOutIso ? new Date(checkOutIso).getTime() : Date.now();
  const diffMs = Math.max(0, end - start);
  return Number((diffMs / (1000 * 60 * 60)).toFixed(2));
}

/**
 * Export attendance records array to CSV file download
 */
export function exportAttendanceToCSV(records: AttendanceRecord[], filename = 'Attendance_Report.csv') {
  const headers = [
    'Record ID',
    'Staff Name',
    'Department',
    'Date',
    'Check In Time',
    'Check Out Time',
    'Duration (Hours)',
    'Status',
    'Geofence Status',
    'Geofence Zone',
    'Check-In Lat/Lng',
    'Check-Out Lat/Lng',
    'Work Note'
  ];

  const rows = records.map(r => [
    r.id,
    `"${r.staffName.replace(/"/g, '""')}"`,
    `"${r.department.replace(/"/g, '""')}"`,
    formatDate(r.checkInTime),
    formatTime(r.checkInTime),
    r.checkOutTime ? formatTime(r.checkOutTime) : 'Active Shift',
    r.totalHours,
    r.status,
    r.geofenceStatus,
    `"${r.geofenceZoneName.replace(/"/g, '""')}"`,
    `"${r.checkInCoords.lat.toFixed(5)}, ${r.checkInCoords.lng.toFixed(5)}"`,
    r.checkOutCoords ? `"${r.checkOutCoords.lat.toFixed(5)}, ${r.checkOutCoords.lng.toFixed(5)}"` : 'N/A',
    `"${(r.workNote || '').replace(/"/g, '""')}"`
  ]);

  const csvContent = 'data:text/csv;charset=utf-8,' + [headers.join(','), ...rows.map(e => e.join(','))].join('\n');
  const encodedUri = encodeURI(csvContent);
  const link = document.createElement('a');
  link.setAttribute('href', encodedUri);
  link.setAttribute('download', filename);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}
