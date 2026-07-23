import React, { useState, useEffect, useRef } from 'react';
import {
  StaffMember,
  GeofenceZone,
  AttendanceRecord,
  StaffRole,
  GPSPoint
} from './types';
import {
  loadStoredStaff,
  saveStoredStaff,
  loadStoredRecords,
  saveStoredRecords,
  loadStoredZones,
  saveStoredZones,
  resetAllToDefault
} from './data/mockData';
import { checkGeofence, calculateShiftHours } from './utils/geoUtils';
import { Header } from './components/Header';
import { StaffCheckInView } from './components/StaffCheckInView';
import { ManagerDashboard } from './components/ManagerDashboard';

export default function App() {
  // State initialization
  const [staffList, setStaffList] = useState<StaffMember[]>(() => loadStoredStaff());
  const [zones, setZones] = useState<GeofenceZone[]>(() => loadStoredZones());
  const [records, setRecords] = useState<AttendanceRecord[]>(() => loadStoredRecords());

  // Current active logged-in user (defaults to Alex Johnson)
  const [selectedStaffId, setSelectedStaffId] = useState<string>('staff-1');
  const [currentRole, setCurrentRole] = useState<StaffRole>('staff');

  // Real-time GPS location
  const [userCoords, setUserCoords] = useState<GPSPoint | null>(null);
  const [isGpsSimulating, setIsGpsSimulating] = useState<boolean>(false);
  const [breadcrumbTrail, setBreadcrumbTrail] = useState<GPSPoint[]>([]);

  // Find active staff member
  const currentStaff = staffList.find((s) => s.id === selectedStaffId) || staffList[0];

  // Save changes to localStorage on updates
  useEffect(() => {
    saveStoredStaff(staffList);
  }, [staffList]);

  useEffect(() => {
    saveStoredRecords(records);
  }, [records]);

  useEffect(() => {
    saveStoredZones(zones);
  }, [zones]);

  // Request actual browser geolocation on mount or refresh
  const requestBrowserGps = () => {
    if ('geolocation' in navigator) {
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          const point: GPSPoint = {
            lat: pos.coords.latitude,
            lng: pos.coords.longitude,
            timestamp: new Date().toISOString(),
            accuracy: Math.round(pos.coords.accuracy),
            speed: pos.coords.speed || 0,
            address: 'Browser Geolocation Location'
          };
          setUserCoords(point);

          // Update current staff coordinates
          setStaffList((prev) =>
            prev.map((s) =>
              s.id === selectedStaffId
                ? { ...s, currentCoords: point, lastActiveTime: new Date().toISOString() }
                : s
            )
          );
        },
        (err) => {
          console.warn('Browser geolocation warning / denied:', err.message);
          // Fallback location if geolocation is denied or unavailable
          if (!userCoords) {
            const fallback: GPSPoint = {
              lat: 37.7652,
              lng: -122.4398,
              timestamp: new Date().toISOString(),
              accuracy: 10,
              address: 'Westside Field Site (Default)'
            };
            setUserCoords(fallback);
          }
        },
        { enableHighAccuracy: true, timeout: 10000, maximumAge: 0 }
      );
    }
  };

  useEffect(() => {
    requestBrowserGps();
  }, [selectedStaffId]);

  // GPS Simulation Loop (for field tracking demonstration)
  useEffect(() => {
    let interval: any = null;
    if (isGpsSimulating) {
      interval = setInterval(() => {
        setUserCoords((prev) => {
          const baseLat = prev?.lat || 37.7652;
          const baseLng = prev?.lng || -122.4398;
          
          // Random slight walking drift (~5-15 meters)
          const deltaLat = (Math.random() - 0.48) * 0.00015;
          const deltaLng = (Math.random() - 0.48) * 0.00015;

          const newPoint: GPSPoint = {
            lat: baseLat + deltaLat,
            lng: baseLng + deltaLng,
            timestamp: new Date().toISOString(),
            accuracy: 8,
            speed: 1.1,
            address: 'Active Field Patrol'
          };

          // Append to breadcrumb trail if checked in
          if (currentStaff.status === 'checked_in') {
            setBreadcrumbTrail((trail) => [...trail, newPoint]);
          }

          // Update staff in list
          setStaffList((list) =>
            list.map((s) =>
              s.id === currentStaff.id
                ? {
                    ...s,
                    currentCoords: newPoint,
                    lastActiveTime: new Date().toISOString(),
                    batteryLevel: Math.max(10, (s.batteryLevel || 90) - (Math.random() > 0.8 ? 1 : 0))
                  }
                : s
            )
          );

          return newPoint;
        });
      }, 3000); // update every 3 seconds
    }
    return () => clearInterval(interval);
  }, [isGpsSimulating, currentStaff.id, currentStaff.status]);

  // Handle Check-In
  const handleCheckIn = (staffId: string, note: string, photoUrl?: string) => {
    const coords = userCoords || { lat: 37.7652, lng: -122.4398, timestamp: new Date().toISOString() };
    const geoValidation = checkGeofence(coords, zones);
    const nowIso = new Date().toISOString();

    const newRecord: AttendanceRecord = {
      id: `rec-${Date.now()}`,
      staffId: currentStaff.id,
      staffName: currentStaff.name,
      department: currentStaff.department,
      checkInTime: nowIso,
      checkOutTime: null,
      checkInCoords: coords,
      geofenceZoneName: geoValidation.zoneName,
      geofenceStatus: geoValidation.status,
      totalHours: 0,
      status: geoValidation.status === 'On-Site' ? 'On Time' : 'Regular',
      workNote: note || 'Shift check-in initiated',
      photoUrl,
      routeBreadcrumbs: [coords]
    };

    setRecords((prev) => [newRecord, ...prev]);

    setStaffList((prev) =>
      prev.map((s) =>
        s.id === staffId
          ? {
              ...s,
              status: 'checked_in',
              currentShiftStart: nowIso,
              currentCoords: coords,
              lastActiveTime: nowIso
            }
          : s
      )
    );

    setBreadcrumbTrail([coords]);
  };

  // Handle Check-Out
  const handleCheckOut = (staffId: string, note: string) => {
    const coords = userCoords || { lat: 37.7652, lng: -122.4398, timestamp: new Date().toISOString() };
    const nowIso = new Date().toISOString();

    // Update staff active record
    setRecords((prev) =>
      prev.map((r) => {
        if (r.staffId === staffId && !r.checkOutTime) {
          const totalHours = calculateShiftHours(r.checkInTime, nowIso);
          return {
            ...r,
            checkOutTime: nowIso,
            checkOutCoords: coords,
            totalHours,
            workNote: note ? `${r.workNote ? r.workNote + ' | ' : ''}Out Note: ${note}` : r.workNote,
            routeBreadcrumbs: [...r.routeBreadcrumbs, coords]
          };
        }
        return r;
      })
    );

    setStaffList((prev) =>
      prev.map((s) =>
        s.id === staffId
          ? {
              ...s,
              status: 'checked_out',
              currentShiftStart: undefined,
              lastActiveTime: nowIso
            }
          : s
      )
    );

    setBreadcrumbTrail([]);
  };

  // Handle 30-Minute Break Start
  const handleStartBreak = (staffId: string, durationMinutes: number = 30) => {
    const nowIso = new Date().toISOString();
    setStaffList((prev) =>
      prev.map((s) =>
        s.id === staffId
          ? {
              ...s,
              status: 'on_break',
              breakStartIso: nowIso,
              breakDurationMinutes: durationMinutes,
              lastActiveTime: nowIso
            }
          : s
      )
    );

    // Append break notice to active record
    setRecords((prev) =>
      prev.map((r) => {
        if (r.staffId === staffId && !r.checkOutTime) {
          const timeStr = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
          const breakNote = `[${durationMinutes}-Min Break Started at ${timeStr}]`;
          return {
            ...r,
            workNote: r.workNote ? `${r.workNote} | ${breakNote}` : breakNote
          };
        }
        return r;
      })
    );
  };

  // Handle Break End & Resume Shift
  const handleEndBreak = (staffId: string) => {
    const nowIso = new Date().toISOString();
    setStaffList((prev) =>
      prev.map((s) =>
        s.id === staffId
          ? {
              ...s,
              status: 'checked_in',
              breakStartIso: undefined,
              breakDurationMinutes: undefined,
              lastActiveTime: nowIso
            }
          : s
      )
    );

    setRecords((prev) =>
      prev.map((r) => {
        if (r.staffId === staffId && !r.checkOutTime) {
          const timeStr = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
          const resumeNote = `[Break Ended at ${timeStr}]`;
          return {
            ...r,
            workNote: r.workNote ? `${r.workNote} | ${resumeNote}` : resumeNote
          };
        }
        return r;
      })
    );
  };

  // Manager Override Clock Out
  const handleManagerCheckOutStaff = (staffId: string) => {
    handleCheckOut(staffId, 'Manager clock-out override');
  };

  // Manager Override Clock In
  const handleManagerCheckInStaff = (staffId: string) => {
    const target = staffList.find((s) => s.id === staffId);
    if (!target) return;
    const coords = target.currentCoords || { lat: 37.7749, lng: -122.4194, timestamp: new Date().toISOString() };
    const geoValidation = checkGeofence(coords, zones);
    const nowIso = new Date().toISOString();

    const newRecord: AttendanceRecord = {
      id: `rec-mgr-${Date.now()}`,
      staffId: target.id,
      staffName: target.name,
      department: target.department,
      checkInTime: nowIso,
      checkOutTime: null,
      checkInCoords: coords,
      geofenceZoneName: geoValidation.zoneName,
      geofenceStatus: geoValidation.status,
      totalHours: 0,
      status: 'On Time',
      workNote: 'Manual Manager Clock-In Override',
      routeBreadcrumbs: [coords]
    };

    setRecords((prev) => [newRecord, ...prev]);

    setStaffList((prev) =>
      prev.map((s) =>
        s.id === staffId
          ? { ...s, status: 'checked_in', currentShiftStart: nowIso }
          : s
      )
    );
  };

  // Add new staff
  const handleAddStaff = (newStaff: Partial<StaffMember>) => {
    const staffObj: StaffMember = {
      id: `staff-${Date.now()}`,
      name: newStaff.name || 'New Staff',
      email: newStaff.email || 'staff@company.com',
      role: 'staff',
      department: newStaff.department || 'General',
      avatarUrl: newStaff.avatarUrl || 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&w=200&q=80',
      status: 'checked_out',
      phone: '+1 (555) 100-2000',
      batteryLevel: 95,
      currentCoords: { lat: 37.7749, lng: -122.4194, timestamp: new Date().toISOString() }
    };
    setStaffList((prev) => [...prev, staffObj]);
  };

  // Add new zone
  const handleAddZone = (newZone: Partial<GeofenceZone>) => {
    const zoneObj: GeofenceZone = {
      id: `zone-${Date.now()}`,
      name: newZone.name || 'New Site',
      department: newZone.department || 'General',
      lat: newZone.lat || 37.7749,
      lng: newZone.lng || -122.4194,
      radiusMeters: newZone.radiusMeters || 150,
      address: newZone.address || 'San Francisco, CA',
      isActive: true,
      color: '#ec4899'
    };
    setZones((prev) => [...prev, zoneObj]);
  };

  // Toggle zone active
  const handleToggleZoneActive = (zoneId: string) => {
    setZones((prev) =>
      prev.map((z) => (z.id === zoneId ? { ...z, isActive: !z.isActive } : z))
    );
  };

  // Reset to default
  const handleResetData = () => {
    resetAllToDefault();
    setStaffList(loadStoredStaff());
    setZones(loadStoredZones());
    setRecords(loadStoredRecords());
    setIsGpsSimulating(false);
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 font-sans antialiased selection:bg-emerald-500 selection:text-slate-950">
      
      {/* Header Bar */}
      <Header
        currentRole={currentRole}
        onRoleChange={setCurrentRole}
        selectedStaff={currentStaff}
        staffList={staffList}
        onStaffChange={(s) => {
          setSelectedStaffId(s.id);
          if (s.role === 'manager') {
            setCurrentRole('manager');
          } else {
            setCurrentRole('staff');
          }
        }}
        isGpsSimulating={isGpsSimulating}
        onToggleGpsSimulation={() => setIsGpsSimulating((prev) => !prev)}
        onResetData={handleResetData}
      />

      {/* Main Body Layout */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
        {currentRole === 'staff' ? (
          <StaffCheckInView
            staff={currentStaff}
            zones={zones}
            records={records}
            userCoords={userCoords}
            onCheckIn={handleCheckIn}
            onCheckOut={handleCheckOut}
            onStartBreak={handleStartBreak}
            onEndBreak={handleEndBreak}
            onRequestGps={requestBrowserGps}
            breadcrumbTrail={breadcrumbTrail}
          />
        ) : (
          <ManagerDashboard
            staffList={staffList}
            zones={zones}
            records={records}
            onAddStaff={handleAddStaff}
            onAddZone={handleAddZone}
            onToggleZoneActive={handleToggleZoneActive}
            onManagerCheckOutStaff={handleManagerCheckOutStaff}
            onManagerCheckInStaff={handleManagerCheckInStaff}
          />
        )}
      </main>

    </div>
  );
}
