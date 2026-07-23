import React, { useState, useEffect } from 'react';
import {
  MapPin,
  Clock,
  ShieldCheck,
  AlertTriangle,
  Camera,
  FileText,
  CheckCircle2,
  LogOut,
  Navigation,
  Battery,
  Calendar,
  Layers,
  ChevronRight,
  Upload,
  Info,
  Coffee,
  PauseCircle,
  PlayCircle,
  Timer
} from 'lucide-react';
import { StaffMember, GeofenceZone, AttendanceRecord, GPSPoint } from '../types';
import { checkGeofence, formatTime, formatDate, formatDuration, calculateShiftHours } from '../utils/geoUtils';
import { MapView } from './MapView';

interface StaffCheckInViewProps {
  staff: StaffMember;
  zones: GeofenceZone[];
  records: AttendanceRecord[];
  userCoords: GPSPoint | null;
  onCheckIn: (staffId: string, note: string, photoUrl?: string) => void;
  onCheckOut: (staffId: string, note: string) => void;
  onStartBreak: (staffId: string, durationMinutes?: number) => void;
  onEndBreak: (staffId: string) => void;
  onRequestGps: () => void;
  breadcrumbTrail: GPSPoint[];
}

export const StaffCheckInView: React.FC<StaffCheckInViewProps> = ({
  staff,
  zones,
  records,
  userCoords,
  onCheckIn,
  onCheckOut,
  onStartBreak,
  onEndBreak,
  onRequestGps,
  breadcrumbTrail,
}) => {
  const [workNote, setWorkNote] = useState('');
  const [photoUrl, setPhotoUrl] = useState<string>('');
  const [showCheckInModal, setShowCheckInModal] = useState(false);
  const [showCheckOutModal, setShowCheckOutModal] = useState(false);
  const [showBreakModal, setShowBreakModal] = useState(false);
  const [selectedBreakMinutes, setSelectedBreakMinutes] = useState<number>(30);
  const [shiftSeconds, setShiftSeconds] = useState<number>(0);
  const [breakRemainingSeconds, setBreakRemainingSeconds] = useState<number>(1800);

  const isCheckedIn = staff.status === 'checked_in';
  const isOnBreak = staff.status === 'on_break';

  // Live timer for active shift
  useEffect(() => {
    let interval: any = null;
    if (isCheckedIn && staff.currentShiftStart) {
      const updateTimer = () => {
        const start = new Date(staff.currentShiftStart!).getTime();
        const diffSec = Math.max(0, Math.floor((Date.now() - start) / 1000));
        setShiftSeconds(diffSec);
      };
      updateTimer();
      interval = setInterval(updateTimer, 1000);
    } else {
      setShiftSeconds(0);
    }
    return () => clearInterval(interval);
  }, [isCheckedIn, staff.currentShiftStart]);

  // Live countdown timer for active break
  useEffect(() => {
    let interval: any = null;
    if (isOnBreak && staff.breakStartIso) {
      const updateBreakTimer = () => {
        const start = new Date(staff.breakStartIso!).getTime();
        const totalSec = (staff.breakDurationMinutes || 30) * 60;
        const elapsedSec = Math.max(0, Math.floor((Date.now() - start) / 1000));
        const remaining = Math.max(0, totalSec - elapsedSec);
        setBreakRemainingSeconds(remaining);
      };
      updateBreakTimer();
      interval = setInterval(updateBreakTimer, 1000);
    } else {
      setBreakRemainingSeconds(1800);
    }
    return () => clearInterval(interval);
  }, [isOnBreak, staff.breakStartIso, staff.breakDurationMinutes]);

  const formatCountdown = (totalSec: number) => {
    const mins = Math.floor(totalSec / 60);
    const secs = totalSec % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  // Geofence status for current coords
  const currentCoords = userCoords || staff.currentCoords || { lat: 37.7749, lng: -122.4194, timestamp: new Date().toISOString() };
  const geofenceResult = checkGeofence(currentCoords, zones);

  // Filter records for this specific staff member
  const staffRecords = records.filter((r) => r.staffId === staff.id);

  const handleConfirmCheckIn = () => {
    onCheckIn(staff.id, workNote, photoUrl);
    setWorkNote('');
    setPhotoUrl('');
    setShowCheckInModal(false);
  };

  const handleConfirmCheckOut = () => {
    onCheckOut(staff.id, workNote);
    setWorkNote('');
    setShowCheckOutModal(false);
  };

  const handleConfirmStartBreak = () => {
    onStartBreak(staff.id, selectedBreakMinutes);
    setShowBreakModal(false);
  };

  // Sample photo choices for work site proof
  const samplePhotos = [
    'https://images.unsplash.com/photo-1541888946425-d0fbb186a5b3?auto=format&fit=crop&w=400&q=80',
    'https://images.unsplash.com/photo-1504307651254-35680f356dfd?auto=format&fit=crop&w=400&q=80',
    'https://images.unsplash.com/photo-1581092160607-ee22621dd758?auto=format&fit=crop&w=400&q=80'
  ];

  return (
    <div className="space-y-6">
      
      {/* Top Banner & Quick Check-In Action Card */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-xl relative overflow-hidden">
        {/* Decorative background glow */}
        <div
          className={`absolute -top-24 -right-24 w-72 h-72 rounded-full blur-3xl opacity-20 pointer-events-none ${
            isCheckedIn ? 'bg-emerald-500' : isOnBreak ? 'bg-amber-500' : 'bg-blue-500'
          }`}
        />

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-center relative z-10">
          
          {/* Staff Info & Active Status */}
          <div className="space-y-3 lg:col-span-1">
            <div className="flex items-center gap-3">
              <img
                src={staff.avatarUrl}
                alt={staff.name}
                className={`w-14 h-14 rounded-2xl object-cover border-2 shadow-lg ${
                  isCheckedIn
                    ? 'border-emerald-500/40'
                    : isOnBreak
                    ? 'border-amber-500/60'
                    : 'border-slate-700'
                }`}
              />
              <div>
                <h2 className="text-xl font-bold text-slate-100 flex items-center gap-2">
                  {staff.name}
                </h2>
                <p className="text-xs font-medium text-slate-400">
                  {staff.department} • {staff.email}
                </p>
                <div className="flex items-center gap-2 mt-1">
                  <span
                    className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-bold border ${
                      isCheckedIn
                        ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40'
                        : isOnBreak
                        ? 'bg-amber-500/20 text-amber-300 border-amber-500/40'
                        : 'bg-slate-800 text-slate-400 border-slate-700'
                    }`}
                  >
                    <span
                      className={`w-2 h-2 rounded-full ${
                        isCheckedIn
                          ? 'bg-emerald-400 animate-ping'
                          : isOnBreak
                          ? 'bg-amber-400 animate-pulse'
                          : 'bg-slate-500'
                      }`}
                    />
                    {isCheckedIn
                      ? 'SHIFT ACTIVE'
                      : isOnBreak
                      ? `ON ${staff.breakDurationMinutes || 30}-MIN BREAK`
                      : 'CHECKED OUT'}
                  </span>
                  <span className="text-[11px] text-slate-400 flex items-center gap-1">
                    <Battery className="w-3.5 h-3.5 text-slate-400" />
                    {staff.batteryLevel || 90}%
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* Live Geofence Proximity Card */}
          <div className="bg-slate-950/80 rounded-xl p-4 border border-slate-800/80 space-y-2 lg:col-span-1">
            <div className="flex items-center justify-between text-xs text-slate-400">
              <span className="flex items-center gap-1 font-semibold text-slate-300">
                <Navigation className="w-3.5 h-3.5 text-blue-400" />
                Live Geofence Validation
              </span>
              <button
                onClick={onRequestGps}
                className="text-xs text-emerald-400 hover:underline flex items-center gap-1 font-medium"
              >
                Refresh GPS
              </button>
            </div>

            <div className="flex items-start gap-2.5">
              <div
                className={`p-2 rounded-lg mt-0.5 ${
                  geofenceResult.status === 'On-Site'
                    ? 'bg-emerald-500/20 text-emerald-400'
                    : geofenceResult.status === 'Remote/Field'
                    ? 'bg-amber-500/20 text-amber-400'
                    : 'bg-rose-500/20 text-rose-400'
                }`}
              >
                {geofenceResult.status === 'On-Site' ? (
                  <ShieldCheck className="w-5 h-5" />
                ) : (
                  <AlertTriangle className="w-5 h-5" />
                )}
              </div>
              <div className="space-y-0.5">
                <p className="text-sm font-bold text-slate-200">{geofenceResult.zoneName}</p>
                <p className="text-xs text-slate-400">
                  Status:{' '}
                  <span
                    className={`font-semibold ${
                      geofenceResult.status === 'On-Site'
                        ? 'text-emerald-400'
                        : geofenceResult.status === 'Remote/Field'
                        ? 'text-amber-400'
                        : 'text-rose-400'
                    }`}
                  >
                    {geofenceResult.status}
                  </span>
                  {geofenceResult.distanceMeters !== undefined && (
                    <span className="text-slate-500">
                      {' '}
                      ({Math.round(geofenceResult.distanceMeters)}m from zone center)
                    </span>
                  )}
                </p>
                <p className="text-[11px] font-mono text-slate-500 truncate">
                  GPS: {currentCoords.lat.toFixed(5)}, {currentCoords.lng.toFixed(5)}
                </p>
              </div>
            </div>
          </div>

          {/* Shift Clock & Primary Action Button */}
          <div className="bg-slate-950/80 rounded-xl p-4 border border-slate-800/80 flex flex-col items-center justify-center space-y-3 lg:col-span-1">
            {isCheckedIn ? (
              <>
                <div className="text-center">
                  <p className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Active Shift Duration</p>
                  <p className="text-2xl font-black font-mono text-emerald-400 tracking-tight mt-0.5">
                    {formatDuration(shiftSeconds)}
                  </p>
                  <p className="text-[11px] text-slate-500">
                    Checked in at {formatTime(staff.currentShiftStart)}
                  </p>
                </div>

                <div className="grid grid-cols-2 gap-2 w-full">
                  <button
                    onClick={() => {
                      setSelectedBreakMinutes(30);
                      setShowBreakModal(true);
                    }}
                    className="py-2.5 px-3 rounded-xl bg-amber-500/20 hover:bg-amber-500/30 text-amber-300 font-bold text-xs border border-amber-500/40 flex items-center justify-center gap-1.5 transition-all active:scale-[0.98]"
                  >
                    <Coffee className="w-4 h-4 text-amber-400" />
                    30 MIN BREAK
                  </button>
                  <button
                    onClick={() => setShowCheckOutModal(true)}
                    className="py-2.5 px-3 rounded-xl bg-gradient-to-r from-rose-600 to-red-500 hover:from-rose-500 hover:to-red-400 text-white font-bold text-xs shadow-lg shadow-rose-600/20 flex items-center justify-center gap-1.5 transition-all active:scale-[0.98]"
                  >
                    <LogOut className="w-4 h-4" />
                    CHECK OUT
                  </button>
                </div>
              </>
            ) : isOnBreak ? (
              <>
                <div className="text-center space-y-1">
                  <div className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-amber-500/10 border border-amber-500/30 text-amber-400 text-[10px] font-bold uppercase tracking-wider">
                    <Coffee className="w-3 h-3 text-amber-400" />
                    {staff.breakDurationMinutes || 30}-Minute Break Active
                  </div>
                  <p className="text-2xl font-black font-mono text-amber-300 tracking-tight">
                    {formatCountdown(breakRemainingSeconds)}
                  </p>
                  <p className="text-[11px] text-slate-400">
                    {breakRemainingSeconds === 0 ? (
                      <span className="text-emerald-400 font-bold animate-pulse">Break time is up! Ready to resume.</span>
                    ) : (
                      `Started at ${formatTime(staff.breakStartIso)}`
                    )}
                  </p>
                </div>

                {/* Progress bar */}
                <div className="w-full bg-slate-900 h-2 rounded-full overflow-hidden border border-slate-800">
                  <div
                    className="bg-amber-400 h-full transition-all duration-1000"
                    style={{
                      width: `${Math.min(
                        100,
                        (1 - breakRemainingSeconds / ((staff.breakDurationMinutes || 30) * 60)) * 100
                      )}%`
                    }}
                  />
                </div>

                <button
                  onClick={() => onEndBreak(staff.id)}
                  className="w-full py-2.5 px-4 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-extrabold text-xs shadow-lg shadow-emerald-500/20 flex items-center justify-center gap-2 transition-all active:scale-[0.98]"
                >
                  <PlayCircle className="w-4 h-4 text-slate-950" />
                  RESUME SHIFT NOW
                </button>
              </>
            ) : (
              <>
                <div className="text-center space-y-1">
                  <p className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Off Duty</p>
                  <p className="text-sm text-slate-300">Ready to start your work shift?</p>
                </div>
                <button
                  onClick={() => setShowCheckInModal(true)}
                  className="w-full py-3 px-4 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-400 hover:from-emerald-400 hover:to-teal-300 text-slate-950 font-extrabold text-sm shadow-lg shadow-emerald-500/20 flex items-center justify-center gap-2 transition-all active:scale-[0.98]"
                >
                  <CheckCircle2 className="w-5 h-5 text-slate-950" />
                  CHECK IN NOW
                </button>
              </>
            )}
          </div>

        </div>
      </div>

      {/* Main Content Grid: Live Map & Shift Log */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Column 1 & 2: Map View with Live Breadcrumbs */}
        <div className="lg:col-span-2 space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-base font-bold text-slate-100 flex items-center gap-2">
                <MapPin className="w-4 h-4 text-emerald-400" />
                Live GPS Location & Geofence Map
              </h3>
              <p className="text-xs text-slate-400">
                Real-time satellite coordinates and geofence boundary monitoring
              </p>
            </div>
            {isCheckedIn && (
              <span className="text-xs text-emerald-400 bg-emerald-500/10 px-2.5 py-1 rounded-full border border-emerald-500/20 font-mono font-medium">
                Trail Points: {breadcrumbTrail.length}
              </span>
            )}
          </div>

          <MapView
            staffMembers={[staff]}
            zones={zones}
            userCoords={currentCoords}
            breadcrumbTrail={breadcrumbTrail}
            height="460px"
          />
        </div>

        {/* Column 3: Personal Attendance Records Log */}
        <div className="lg:col-span-1 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-base font-bold text-slate-100 flex items-center gap-2">
              <Clock className="w-4 h-4 text-blue-400" />
              Recent Attendance History
            </h3>
            <span className="text-xs text-slate-400 font-medium">
              {staffRecords.length} Shifts
            </span>
          </div>

          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 space-y-3 max-h-[460px] overflow-y-auto">
            {staffRecords.length === 0 ? (
              <div className="text-center py-10 text-slate-500 space-y-2">
                <Calendar className="w-8 h-8 mx-auto opacity-40 text-slate-400" />
                <p className="text-xs">No check-in history logged yet.</p>
              </div>
            ) : (
              staffRecords.map((record) => (
                <div
                  key={record.id}
                  className="bg-slate-950 p-3.5 rounded-xl border border-slate-800 hover:border-slate-700 transition-all space-y-2 text-xs"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-slate-200">
                      {formatDate(record.checkInTime)}
                    </span>
                    <span
                      className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${
                        record.status === 'On Time'
                          ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/30'
                          : record.status === 'Late'
                          ? 'bg-amber-500/10 text-amber-400 border-amber-500/30'
                          : 'bg-blue-500/10 text-blue-400 border-blue-500/30'
                      }`}
                    >
                      {record.status}
                    </span>
                  </div>

                  <div className="grid grid-cols-2 gap-2 text-[11px] text-slate-400 pt-1">
                    <div>
                      <p className="text-slate-500 text-[10px]">CHECK IN</p>
                      <p className="font-semibold text-slate-300">{formatTime(record.checkInTime)}</p>
                    </div>
                    <div>
                      <p className="text-slate-500 text-[10px]">CHECK OUT</p>
                      <p className="font-semibold text-slate-300">
                        {record.checkOutTime ? formatTime(record.checkOutTime) : 'Active Shift'}
                      </p>
                    </div>
                  </div>

                  <div className="pt-2 border-t border-slate-800/80 flex items-center justify-between text-[11px]">
                    <span className="text-slate-400 flex items-center gap-1">
                      📍 {record.geofenceZoneName}
                    </span>
                    <span className="font-mono font-bold text-slate-300">{record.totalHours} hrs</span>
                  </div>

                  {record.workNote && (
                    <p className="text-[11px] text-slate-400 italic bg-slate-900 p-2 rounded-lg border border-slate-800/60 mt-1">
                      "{record.workNote}"
                    </p>
                  )}

                  {record.photoUrl && (
                    <img
                      src={record.photoUrl}
                      alt="Work attachment"
                      className="w-full h-24 object-cover rounded-lg border border-slate-800 mt-2"
                    />
                  )}
                </div>
              ))
            )}
          </div>
        </div>

      </div>

      {/* Check-In Modal */}
      {showCheckInModal && (
        <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl max-w-md w-full p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <h3 className="text-base font-bold text-slate-100 flex items-center gap-2">
                <CheckCircle2 className="w-5 h-5 text-emerald-400" />
                Confirm Shift Check-In
              </h3>
              <button
                onClick={() => setShowCheckInModal(false)}
                className="text-slate-400 hover:text-slate-200 text-sm font-bold"
              >
                ✕
              </button>
            </div>

            <div className="bg-slate-950 p-3 rounded-xl border border-slate-800 text-xs space-y-1.5">
              <p className="flex justify-between text-slate-400">
                <span>Staff Member:</span>
                <span className="text-slate-200 font-semibold">{staff.name}</span>
              </p>
              <p className="flex justify-between text-slate-400">
                <span>Validated Geofence:</span>
                <span className="text-emerald-400 font-semibold">{geofenceResult.zoneName}</span>
              </p>
              <p className="flex justify-between text-slate-400">
                <span>GPS Location:</span>
                <span className="font-mono text-[10px] text-slate-300">
                  {currentCoords.lat.toFixed(5)}, {currentCoords.lng.toFixed(5)}
                </span>
              </p>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-slate-300 flex items-center gap-1">
                <FileText className="w-3.5 h-3.5 text-blue-400" />
                Work Note / Task Objective (Optional)
              </label>
              <textarea
                value={workNote}
                onChange={(e) => setWorkNote(e.target.value)}
                placeholder="e.g. Starting site maintenance, equipment inspection, client delivery..."
                className="w-full bg-slate-950 border border-slate-800 rounded-xl p-2.5 text-xs text-slate-200 focus:outline-none focus:border-emerald-500 min-h-[70px]"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-slate-300 flex items-center gap-1">
                <Camera className="w-3.5 h-3.5 text-amber-400" />
                Attach Work Site Photo (Optional)
              </label>
              <div className="grid grid-cols-3 gap-2">
                {samplePhotos.map((url, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => setPhotoUrl(photoUrl === url ? '' : url)}
                    className={`relative rounded-lg overflow-hidden border-2 transition-all ${
                      photoUrl === url ? 'border-emerald-400 scale-[1.02]' : 'border-slate-800 opacity-60 hover:opacity-100'
                    }`}
                  >
                    <img src={url} alt={`Sample ${idx}`} className="w-full h-16 object-cover" />
                  </button>
                ))}
              </div>
            </div>

            <div className="pt-2 flex items-center gap-3">
              <button
                type="button"
                onClick={() => setShowCheckInModal(false)}
                className="w-1/2 py-2.5 px-4 rounded-xl bg-slate-800 text-slate-300 font-semibold text-xs hover:bg-slate-700"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmCheckIn}
                className="w-1/2 py-2.5 px-4 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-xs shadow-lg shadow-emerald-500/20"
              >
                Confirm & Start Shift
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Check-Out Modal */}
      {showCheckOutModal && (
        <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl max-w-md w-full p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <h3 className="text-base font-bold text-slate-100 flex items-center gap-2">
                <LogOut className="w-5 h-5 text-rose-400" />
                Confirm Shift Check-Out
              </h3>
              <button
                onClick={() => setShowCheckOutModal(false)}
                className="text-slate-400 hover:text-slate-200 text-sm font-bold"
              >
                ✕
              </button>
            </div>

            <div className="bg-slate-950 p-3 rounded-xl border border-slate-800 text-xs space-y-1.5">
              <p className="flex justify-between text-slate-400">
                <span>Shift Duration:</span>
                <span className="text-emerald-400 font-bold font-mono">{formatDuration(shiftSeconds)}</span>
              </p>
              <p className="flex justify-between text-slate-400">
                <span>Check Out GPS:</span>
                <span className="font-mono text-[10px] text-slate-300">
                  {currentCoords.lat.toFixed(5)}, {currentCoords.lng.toFixed(5)}
                </span>
              </p>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-slate-300">End of Shift Summary / Notes</label>
              <textarea
                value={workNote}
                onChange={(e) => setWorkNote(e.target.value)}
                placeholder="Briefly describe completed tasks or hand-off notes..."
                className="w-full bg-slate-950 border border-slate-800 rounded-xl p-2.5 text-xs text-slate-200 focus:outline-none focus:border-rose-500 min-h-[80px]"
              />
            </div>

            <div className="pt-2 flex items-center gap-3">
              <button
                type="button"
                onClick={() => setShowCheckOutModal(false)}
                className="w-1/2 py-2.5 px-4 rounded-xl bg-slate-800 text-slate-300 font-semibold text-xs hover:bg-slate-700"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmCheckOut}
                className="w-1/2 py-2.5 px-4 rounded-xl bg-rose-600 hover:bg-rose-500 text-white font-bold text-xs shadow-lg shadow-rose-600/20"
              >
                Check Out & Save
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Start Break Selection Modal */}
      {showBreakModal && (
        <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl max-w-md w-full p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <h3 className="text-base font-bold text-slate-100 flex items-center gap-2">
                <Coffee className="w-5 h-5 text-amber-400" />
                Start Shift Break
              </h3>
              <button
                onClick={() => setShowBreakModal(false)}
                className="text-slate-400 hover:text-slate-200 text-sm font-bold"
              >
                ✕
              </button>
            </div>

            <p className="text-xs text-slate-300">
              Select your scheduled break duration. A live countdown timer will track your break time.
            </p>

            {/* Break Duration Presets */}
            <div className="grid grid-cols-3 gap-2">
              {[15, 30, 45].map((mins) => (
                <button
                  key={mins}
                  type="button"
                  onClick={() => setSelectedBreakMinutes(mins)}
                  className={`p-3 rounded-xl border text-center transition-all ${
                    selectedBreakMinutes === mins
                      ? 'bg-amber-500/20 border-amber-500 text-amber-300 font-bold scale-[1.02]'
                      : 'bg-slate-950 border-slate-800 text-slate-400 hover:text-slate-200'
                  }`}
                >
                  <p className="text-lg font-black font-mono">{mins}</p>
                  <p className="text-[10px] font-semibold uppercase">MINUTES</p>
                  {mins === 30 && (
                    <span className="inline-block mt-1 text-[9px] bg-amber-500/30 text-amber-200 px-1.5 py-0.5 rounded font-bold">
                      STANDARD
                    </span>
                  )}
                </button>
              ))}
            </div>

            <div className="bg-slate-950 p-3 rounded-xl border border-slate-800 text-xs text-slate-400 space-y-1">
              <p className="flex justify-between">
                <span>Staff Member:</span>
                <span className="text-slate-200 font-semibold">{staff.name}</span>
              </p>
              <p className="flex justify-between">
                <span>Selected Break:</span>
                <span className="text-amber-400 font-bold">{selectedBreakMinutes} Minutes</span>
              </p>
              <p className="flex justify-between">
                <span>Auto-Log Status:</span>
                <span className="text-emerald-400 font-medium">Recorded in Shift History</span>
              </p>
            </div>

            <div className="pt-2 flex items-center gap-3">
              <button
                type="button"
                onClick={() => setShowBreakModal(false)}
                className="w-1/2 py-2.5 px-4 rounded-xl bg-slate-800 text-slate-300 font-semibold text-xs hover:bg-slate-700"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmStartBreak}
                className="w-1/2 py-2.5 px-4 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs shadow-lg shadow-amber-500/20 flex items-center justify-center gap-1.5"
              >
                <Coffee className="w-4 h-4 text-slate-950" />
                Start {selectedBreakMinutes}-Min Break
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
};
