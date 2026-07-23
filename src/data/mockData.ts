import { StaffMember, GeofenceZone, AttendanceRecord } from '../types';

// Default HQ Reference Lat/Lng (e.g., Central Tech District)
export const DEFAULT_MAP_CENTER = { lat: 37.7749, lng: -122.4194 }; // San Francisco area coordinates

export const INITIAL_GEOFENCE_ZONES: GeofenceZone[] = [
  {
    id: 'zone-hq',
    name: 'Corporate HQ & Innovation Hub',
    department: 'General / Admin',
    lat: 37.7749,
    lng: -122.4194,
    radiusMeters: 150,
    address: '500 Howard St, San Francisco, CA',
    isActive: true,
    color: '#3b82f6', // blue
  },
  {
    id: 'zone-logistics',
    name: 'North Logistics Depot',
    department: 'Logistics',
    lat: 37.7833,
    lng: -122.4167,
    radiusMeters: 200,
    address: '1200 Market St, San Francisco, CA',
    isActive: true,
    color: '#10b981', // green
  },
  {
    id: 'zone-field-west',
    name: 'Westside Field Operations Site',
    department: 'Field Engineering',
    lat: 37.7650,
    lng: -122.4400,
    radiusMeters: 180,
    address: '800 Golden Gate Ave, San Francisco, CA',
    isActive: true,
    color: '#f59e0b', // amber
  },
  {
    id: 'zone-south-facility',
    name: 'South Bay Assembly Plant',
    department: 'Manufacturing',
    lat: 37.7500,
    lng: -122.4100,
    radiusMeters: 250,
    address: '2100 3rd St, San Francisco, CA',
    isActive: true,
    color: '#8b5cf6', // purple
  }
];

export const INITIAL_STAFF_MEMBERS: StaffMember[] = [
  {
    id: 'staff-1',
    name: 'Alex Johnson',
    email: 'alex.j@company.com',
    role: 'staff',
    department: 'Field Engineering',
    avatarUrl: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=200&q=80',
    status: 'checked_in',
    phone: '+1 (555) 234-5678',
    assignedZoneId: 'zone-field-west',
    currentShiftStart: new Date(Date.now() - 3.5 * 3600 * 1000).toISOString(), // 3.5 hours ago
    batteryLevel: 88,
    lastActiveTime: new Date().toISOString(),
    currentCoords: {
      lat: 37.7652,
      lng: -122.4398,
      timestamp: new Date().toISOString(),
      accuracy: 12,
      speed: 0.5,
      address: 'Near Westside Field Operations'
    }
  },
  {
    id: 'staff-2',
    name: 'Marcus Vance',
    email: 'marcus.v@company.com',
    role: 'staff',
    department: 'Logistics',
    avatarUrl: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=200&q=80',
    status: 'checked_in',
    phone: '+1 (555) 876-5432',
    assignedZoneId: 'zone-logistics',
    currentShiftStart: new Date(Date.now() - 5.2 * 3600 * 1000).toISOString(),
    batteryLevel: 62,
    lastActiveTime: new Date().toISOString(),
    currentCoords: {
      lat: 37.7830,
      lng: -122.4162,
      timestamp: new Date().toISOString(),
      accuracy: 8,
      speed: 1.2,
      address: 'North Logistics Depot Gate 3'
    }
  },
  {
    id: 'staff-3',
    name: 'David Kim',
    email: 'david.k@company.com',
    role: 'staff',
    department: 'Field Engineering',
    avatarUrl: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&w=200&q=80',
    status: 'checked_out',
    phone: '+1 (555) 345-6789',
    assignedZoneId: 'zone-hq',
    batteryLevel: 95,
    lastActiveTime: new Date(Date.now() - 1200000).toISOString(),
    currentCoords: {
      lat: 37.7751,
      lng: -122.4190,
      timestamp: new Date().toISOString(),
      accuracy: 15,
      address: '500 Howard St, HQ'
    }
  },
  {
    id: 'staff-4',
    name: 'Elena Rostova',
    email: 'elena.r@company.com',
    role: 'staff',
    department: 'Quality Inspection',
    avatarUrl: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?auto=format&fit=crop&w=200&q=80',
    status: 'checked_in',
    phone: '+1 (555) 456-7890',
    assignedZoneId: 'zone-south-facility',
    currentShiftStart: new Date(Date.now() - 2.1 * 3600 * 1000).toISOString(),
    batteryLevel: 45,
    lastActiveTime: new Date().toISOString(),
    currentCoords: {
      lat: 37.7505,
      lng: -122.4105,
      timestamp: new Date().toISOString(),
      accuracy: 10,
      address: 'South Bay Assembly Plant Unit B'
    }
  },
  {
    id: 'staff-5',
    name: 'Sarah Jenkins',
    email: 'sarah.j@company.com',
    role: 'manager',
    department: 'Operations & HR',
    avatarUrl: 'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?auto=format&fit=crop&w=200&q=80',
    status: 'checked_in',
    phone: '+1 (555) 999-0011',
    assignedZoneId: 'zone-hq',
    currentShiftStart: new Date(Date.now() - 6.0 * 3600 * 1000).toISOString(),
    batteryLevel: 91,
    lastActiveTime: new Date().toISOString(),
    currentCoords: {
      lat: 37.7749,
      lng: -122.4194,
      timestamp: new Date().toISOString(),
      accuracy: 5,
      address: '500 Howard St Executive Floor'
    }
  }
];

// Helper to create historical records for past 7 days
function generateHistoricalRecords(): AttendanceRecord[] {
  const records: AttendanceRecord[] = [];
  const now = Date.now();
  const dayMs = 24 * 3600 * 1000;

  // Past 5 work days
  for (let i = 1; i <= 5; i++) {
    const dayDate = new Date(now - i * dayMs);
    dayDate.setHours(8, 30, 0, 0); // 8:30 AM start standard

    // Alex Johnson
    const alexStart = new Date(dayDate.getTime() + (Math.random() * 20 - 10) * 60000); // around 8:30
    const alexEnd = new Date(alexStart.getTime() + 8.2 * 3600 * 1000);
    records.push({
      id: `rec-alex-day-${i}`,
      staffId: 'staff-1',
      staffName: 'Alex Johnson',
      department: 'Field Engineering',
      checkInTime: alexStart.toISOString(),
      checkOutTime: alexEnd.toISOString(),
      checkInCoords: { lat: 37.7650, lng: -122.4400, timestamp: alexStart.toISOString(), accuracy: 10, address: 'Westside Field Site' },
      checkOutCoords: { lat: 37.7651, lng: -122.4399, timestamp: alexEnd.toISOString(), accuracy: 12, address: 'Westside Field Site' },
      geofenceZoneName: 'Westside Field Operations Site',
      geofenceStatus: 'On-Site',
      totalHours: 8.2,
      status: 'On Time',
      workNote: i === 1 ? 'Completed transformer calibration at substation B' : 'Scheduled routine maintenance check',
      routeBreadcrumbs: [
        { lat: 37.7650, lng: -122.4400, timestamp: alexStart.toISOString() },
        { lat: 37.7654, lng: -122.4390, timestamp: new Date(alexStart.getTime() + 2 * 3600 * 1000).toISOString() },
        { lat: 37.7651, lng: -122.4399, timestamp: alexEnd.toISOString() }
      ]
    });

    // Marcus Vance (Logistics)
    const marcusIsLate = i === 2 || i === 4;
    const marcusStart = new Date(dayDate.getTime() + (marcusIsLate ? 35 : 5) * 60000); // 9:05 AM if late
    const marcusEnd = new Date(marcusStart.getTime() + (marcusIsLate ? 8.8 : 8.0) * 3600 * 1000);
    records.push({
      id: `rec-marcus-day-${i}`,
      staffId: 'staff-2',
      staffName: 'Marcus Vance',
      department: 'Logistics',
      checkInTime: marcusStart.toISOString(),
      checkOutTime: marcusEnd.toISOString(),
      checkInCoords: { lat: 37.7833, lng: -122.4167, timestamp: marcusStart.toISOString(), accuracy: 8, address: 'North Logistics Depot' },
      checkOutCoords: { lat: 37.7835, lng: -122.4165, timestamp: marcusEnd.toISOString(), accuracy: 9, address: 'North Logistics Depot' },
      geofenceZoneName: 'North Logistics Depot',
      geofenceStatus: 'On-Site',
      totalHours: marcusIsLate ? 8.8 : 8.0,
      status: marcusIsLate ? 'Late' : 'On Time',
      workNote: marcusIsLate ? 'Delayed due to highway delivery queue' : 'Fleet loading & manifest verification',
      routeBreadcrumbs: [
        { lat: 37.7833, lng: -122.4167, timestamp: marcusStart.toISOString() },
        { lat: 37.7835, lng: -122.4165, timestamp: marcusEnd.toISOString() }
      ]
    });

    // David Kim
    const davidStart = new Date(dayDate.getTime() + (Math.random() * 10) * 60000);
    const davidEnd = new Date(davidStart.getTime() + 7.9 * 3600 * 1000);
    records.push({
      id: `rec-david-day-${i}`,
      staffId: 'staff-3',
      staffName: 'David Kim',
      department: 'Field Engineering',
      checkInTime: davidStart.toISOString(),
      checkOutTime: davidEnd.toISOString(),
      checkInCoords: { lat: 37.7749, lng: -122.4194, timestamp: davidStart.toISOString(), accuracy: 15, address: 'HQ Admin Building' },
      checkOutCoords: { lat: 37.7750, lng: -122.4195, timestamp: davidEnd.toISOString(), accuracy: 14, address: 'HQ Admin Building' },
      geofenceZoneName: 'Corporate HQ & Innovation Hub',
      geofenceStatus: 'On-Site',
      totalHours: 7.9,
      status: 'On Time',
      workNote: 'Server rack cabling & network switch update',
      routeBreadcrumbs: [
        { lat: 37.7749, lng: -122.4194, timestamp: davidStart.toISOString() }
      ]
    });

    // Elena (Quality Inspection) - One remote field breach case
    const isRemoteBreach = i === 3;
    const elenaStart = new Date(dayDate.getTime() + 12 * 60000);
    const elenaEnd = new Date(elenaStart.getTime() + 8.5 * 3600 * 1000);
    records.push({
      id: `rec-elena-day-${i}`,
      staffId: 'staff-4',
      staffName: 'Elena Rostova',
      department: 'Quality Inspection',
      checkInTime: elenaStart.toISOString(),
      checkOutTime: elenaEnd.toISOString(),
      checkInCoords: isRemoteBreach
        ? { lat: 37.7900, lng: -122.4000, timestamp: elenaStart.toISOString(), accuracy: 25, address: 'Off-site Supplier Facility (Remote)' }
        : { lat: 37.7500, lng: -122.4100, timestamp: elenaStart.toISOString(), accuracy: 10, address: 'South Bay Assembly Plant' },
      checkOutCoords: { lat: 37.7502, lng: -122.4101, timestamp: elenaEnd.toISOString(), accuracy: 10, address: 'South Bay Assembly Plant' },
      geofenceZoneName: isRemoteBreach ? 'Supplier Remote Site (Out of Zone)' : 'South Bay Assembly Plant',
      geofenceStatus: isRemoteBreach ? 'Geofence Breach' : 'On-Site',
      totalHours: 8.5,
      status: isRemoteBreach ? 'Overtime' : 'On Time',
      workNote: isRemoteBreach ? 'Emergency supplier audit at off-site vendor location' : 'Batch ISO quality audit',
      routeBreadcrumbs: [
        { lat: 37.7500, lng: -122.4100, timestamp: elenaStart.toISOString() }
      ]
    });
  }

  // Active check-in record for Alex Johnson today
  records.unshift({
    id: 'rec-alex-today',
    staffId: 'staff-1',
    staffName: 'Alex Johnson',
    department: 'Field Engineering',
    checkInTime: new Date(Date.now() - 3.5 * 3600 * 1000).toISOString(),
    checkOutTime: null,
    checkInCoords: {
      lat: 37.7652,
      lng: -122.4398,
      timestamp: new Date(Date.now() - 3.5 * 3600 * 1000).toISOString(),
      accuracy: 12,
      address: 'Westside Field Operations Site'
    },
    geofenceZoneName: 'Westside Field Operations Site',
    geofenceStatus: 'On-Site',
    totalHours: 3.5,
    status: 'On Time',
    workNote: 'Active shift: Monitoring field equipment telemetry',
    routeBreadcrumbs: [
      { lat: 37.7650, lng: -122.4400, timestamp: new Date(Date.now() - 3.5 * 3600 * 1000).toISOString() },
      { lat: 37.7652, lng: -122.4398, timestamp: new Date().toISOString() }
    ]
  });

  return records;
}

const STORAGE_KEY_STAFF = 'geo_attendance_staff_v1';
const STORAGE_KEY_RECORDS = 'geo_attendance_records_v1';
const STORAGE_KEY_ZONES = 'geo_attendance_zones_v1';

export function loadStoredStaff(): StaffMember[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY_STAFF);
    if (raw) return JSON.parse(raw);
  } catch (e) {
    console.error('Failed reading stored staff', e);
  }
  return INITIAL_STAFF_MEMBERS;
}

export function saveStoredStaff(staff: StaffMember[]) {
  try {
    localStorage.setItem(STORAGE_KEY_STAFF, JSON.stringify(staff));
  } catch (e) {
    console.error('Failed saving staff', e);
  }
}

export function loadStoredRecords(): AttendanceRecord[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY_RECORDS);
    if (raw) return JSON.parse(raw);
  } catch (e) {
    console.error('Failed reading stored records', e);
  }
  return generateHistoricalRecords();
}

export function saveStoredRecords(records: AttendanceRecord[]) {
  try {
    localStorage.setItem(STORAGE_KEY_RECORDS, JSON.stringify(records));
  } catch (e) {
    console.error('Failed saving records', e);
  }
}

export function loadStoredZones(): GeofenceZone[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY_ZONES);
    if (raw) return JSON.parse(raw);
  } catch (e) {
    console.error('Failed reading stored zones', e);
  }
  return INITIAL_GEOFENCE_ZONES;
}

export function saveStoredZones(zones: GeofenceZone[]) {
  try {
    localStorage.setItem(STORAGE_KEY_ZONES, JSON.stringify(zones));
  } catch (e) {
    console.error('Failed saving zones', e);
  }
}

export function resetAllToDefault() {
  localStorage.removeItem(STORAGE_KEY_STAFF);
  localStorage.removeItem(STORAGE_KEY_RECORDS);
  localStorage.removeItem(STORAGE_KEY_ZONES);
}
