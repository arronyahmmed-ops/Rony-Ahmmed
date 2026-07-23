export type StaffRole = 'staff' | 'manager';

export type StaffStatus = 'checked_in' | 'checked_out' | 'on_break' | 'off_duty';

export type GeofenceStatus = 'On-Site' | 'Remote/Field' | 'Geofence Breach' | 'Pending GPS';

export type AttendanceStatus = 'On Time' | 'Late' | 'Early Exit' | 'Overtime' | 'Regular';

export interface GPSPoint {
  lat: number;
  lng: number;
  timestamp: string;
  accuracy?: number; // meters
  speed?: number | null; // m/s
  address?: string;
}

export interface StaffMember {
  id: string;
  name: string;
  email: string;
  role: StaffRole;
  department: string;
  avatarUrl: string;
  status: StaffStatus;
  phone: string;
  assignedZoneId?: string;
  currentShiftStart?: string; // ISO string
  breakStartIso?: string; // ISO string when break started
  breakDurationMinutes?: number; // default 30
  batteryLevel?: number; // 0 - 100
  lastActiveTime?: string;
  currentCoords?: GPSPoint;
}

export interface GeofenceZone {
  id: string;
  name: string;
  department: string;
  lat: number;
  lng: number;
  radiusMeters: number;
  address: string;
  isActive: boolean;
  color?: string;
}

export interface AttendanceRecord {
  id: string;
  staffId: string;
  staffName: string;
  department: string;
  checkInTime: string; // ISO string
  checkOutTime?: string | null; // ISO string
  checkInCoords: GPSPoint;
  checkOutCoords?: GPSPoint | null;
  geofenceZoneName: string;
  geofenceStatus: GeofenceStatus;
  totalHours: number; // calculated hours
  status: AttendanceStatus;
  workNote?: string;
  photoUrl?: string;
  routeBreadcrumbs: GPSPoint[];
}

export interface SummaryStats {
  totalShifts: number;
  totalHoursWorked: number;
  onTimePercentage: number;
  lateArrivals: number;
  geofenceComplianceRate: number;
  activeNowCount: number;
  outOfGeofenceCount: number;
}

export interface AiReportData {
  title: string;
  generatedAt: string;
  executiveSummary: string;
  highlights: string[];
  anomalies: string[];
  recommendations: string[];
}
