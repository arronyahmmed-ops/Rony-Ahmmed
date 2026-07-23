import React, { useState } from 'react';
import {
  Users,
  MapPin,
  ShieldCheck,
  AlertTriangle,
  Clock,
  Download,
  Plus,
  Search,
  Filter,
  Sparkles,
  BarChart3,
  Layers,
  FileText,
  UserPlus,
  Edit2,
  Trash2,
  CheckCircle2,
  XCircle,
  TrendingUp,
  Briefcase,
  Printer
} from 'lucide-react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  LineChart,
  Line,
  CartesianGrid
} from 'recharts';
import { StaffMember, GeofenceZone, AttendanceRecord, AiReportData } from '../types';
import { formatDate, formatTime, exportAttendanceToCSV, calculateShiftHours } from '../utils/geoUtils';
import { MapView } from './MapView';

interface ManagerDashboardProps {
  staffList: StaffMember[];
  zones: GeofenceZone[];
  records: AttendanceRecord[];
  onAddStaff: (newStaff: Partial<StaffMember>) => void;
  onAddZone: (newZone: Partial<GeofenceZone>) => void;
  onToggleZoneActive: (zoneId: string) => void;
  onManagerCheckOutStaff: (staffId: string) => void;
  onManagerCheckInStaff: (staffId: string) => void;
}

export const ManagerDashboard: React.FC<ManagerDashboardProps> = ({
  staffList,
  zones,
  records,
  onAddStaff,
  onAddZone,
  onToggleZoneActive,
  onManagerCheckOutStaff,
  onManagerCheckInStaff,
}) => {
  const [activeTab, setActiveTab] = useState<'map' | 'roster' | 'reports' | 'zones'>('map');
  const [searchTerm, setSearchTerm] = useState('');
  const [departmentFilter, setDepartmentFilter] = useState('All');
  const [reportTimeframe, setReportTimeframe] = useState<'Today' | 'Past 7 Days' | 'This Month'>('Past 7 Days');
  
  // AI Report state
  const [aiReport, setAiReport] = useState<AiReportData | null>(null);
  const [isGeneratingAiReport, setIsGeneratingAiReport] = useState(false);
  const [showAiReportModal, setShowAiReportModal] = useState(false);

  // New Staff Modal State
  const [showAddStaffModal, setShowAddStaffModal] = useState(false);
  const [newStaffName, setNewStaffName] = useState('');
  const [newStaffEmail, setNewStaffEmail] = useState('');
  const [newStaffDept, setNewStaffDept] = useState('Field Engineering');

  // New Zone Modal State
  const [showAddZoneModal, setShowAddZoneModal] = useState(false);
  const [newZoneName, setNewZoneName] = useState('');
  const [newZoneAddress, setNewZoneAddress] = useState('');
  const [newZoneLat, setNewZoneLat] = useState<number>(37.7749);
  const [newZoneLng, setNewZoneLng] = useState<number>(-122.4194);
  const [newZoneRadius, setNewZoneRadius] = useState<number>(150);

  // Calculate high level metrics
  const activeStaffCount = staffList.filter((s) => s.status === 'checked_in').length;
  const onSiteCount = records.filter((r) => !r.checkOutTime && r.geofenceStatus === 'On-Site').length;
  const breachCount = records.filter((r) => r.geofenceStatus === 'Geofence Breach').length;
  const lateCount = records.filter((r) => r.status === 'Late').length;
  const totalHoursWorked = Number(records.reduce((acc, curr) => acc + (curr.totalHours || 0), 0).toFixed(1));

  const geofenceComplianceRate = records.length > 0
    ? Math.round(((records.length - breachCount) / records.length) * 100)
    : 100;

  // Filter staff list
  const filteredStaff = staffList.filter((s) => {
    const matchesSearch = s.name.toLowerCase().includes(searchTerm.toLowerCase()) || s.department.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesDept = departmentFilter === 'All' || s.department === departmentFilter;
    return matchesSearch && matchesDept;
  });

  // Recharts Chart Data Processing
  const dailyChartData = [
    { day: 'Mon', onTime: 12, late: 1, remote: 2 },
    { day: 'Tue', onTime: 14, late: 2, remote: 1 },
    { day: 'Wed', onTime: 11, late: 0, remote: 3 },
    { day: 'Thu', onTime: 15, late: 1, remote: 1 },
    { day: 'Fri', onTime: 13, late: 2, remote: 2 },
  ];

  const deptHoursData = [
    { name: 'Field Engineering', value: 145, color: '#3b82f6' },
    { name: 'Logistics', value: 120, color: '#10b981' },
    { name: 'Quality Inspection', value: 85, color: '#f59e0b' },
    { name: 'Operations', value: 60, color: '#8b5cf6' },
  ];

  // AI Report Generation Function
  const handleGenerateAiReport = async () => {
    setIsGeneratingAiReport(true);
    try {
      const response = await fetch('/api/generate-report', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          timeframe: reportTimeframe,
          records: records.slice(0, 20),
          summaryStats: {
            totalShifts: records.length,
            totalHoursWorked,
            onTimePercentage: 88,
            lateArrivals: lateCount,
            geofenceComplianceRate,
            activeNowCount: activeStaffCount
          }
        })
      });

      const data = await response.json();
      if (data.report) {
        setAiReport(data.report);
        setShowAiReportModal(true);
      }
    } catch (e) {
      console.error('Failed generating AI report', e);
    } finally {
      setIsGeneratingAiReport(false);
    }
  };

  const handleCreateStaffSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newStaffName || !newStaffEmail) return;
    onAddStaff({
      name: newStaffName,
      email: newStaffEmail,
      department: newStaffDept,
      role: 'staff',
      status: 'checked_out',
      avatarUrl: 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&w=200&q=80',
    });
    setNewStaffName('');
    setNewStaffEmail('');
    setShowAddStaffModal(false);
  };

  const handleCreateZoneSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newZoneName || !newZoneAddress) return;
    onAddZone({
      name: newZoneName,
      address: newZoneAddress,
      lat: Number(newZoneLat),
      lng: Number(newZoneLng),
      radiusMeters: Number(newZoneRadius),
      department: 'General',
      isActive: true,
      color: '#3b82f6',
    });
    setNewZoneName('');
    setNewZoneAddress('');
    setShowAddZoneModal(false);
  };

  return (
    <div className="space-y-6">
      
      {/* Top Metrics Cards Row */}
      <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
        
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 shadow-lg space-y-1">
          <div className="flex items-center justify-between text-slate-400">
            <span className="text-xs font-semibold">Active Staff Now</span>
            <Users className="w-4 h-4 text-emerald-400" />
          </div>
          <p className="text-2xl font-black text-slate-100 font-mono">
            {activeStaffCount} <span className="text-xs font-normal text-slate-400">/ {staffList.length}</span>
          </p>
          <p className="text-[11px] text-emerald-400 flex items-center gap-1 font-medium">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-ping" />
            Currently on shift
          </p>
        </div>

        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 shadow-lg space-y-1">
          <div className="flex items-center justify-between text-slate-400">
            <span className="text-xs font-semibold">Geofence Compliance</span>
            <ShieldCheck className="w-4 h-4 text-blue-400" />
          </div>
          <p className="text-2xl font-black text-blue-400 font-mono">{geofenceComplianceRate}%</p>
          <p className="text-[11px] text-slate-400">Validated inside active zones</p>
        </div>

        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 shadow-lg space-y-1">
          <div className="flex items-center justify-between text-slate-400">
            <span className="text-xs font-semibold">Total Productive Hours</span>
            <Clock className="w-4 h-4 text-amber-400" />
          </div>
          <p className="text-2xl font-black text-amber-400 font-mono">{totalHoursWorked}h</p>
          <p className="text-[11px] text-slate-400">Logged work shifts</p>
        </div>

        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 shadow-lg space-y-1">
          <div className="flex items-center justify-between text-slate-400">
            <span className="text-xs font-semibold">Late Arrivals</span>
            <AlertTriangle className="w-4 h-4 text-rose-400" />
          </div>
          <p className="text-2xl font-black text-rose-400 font-mono">{lateCount}</p>
          <p className="text-[11px] text-slate-400">Past shift start schedule</p>
        </div>

        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 shadow-lg space-y-1 col-span-2 md:col-span-1">
          <div className="flex items-center justify-between text-slate-400">
            <span className="text-xs font-semibold">Registered Zones</span>
            <MapPin className="w-4 h-4 text-purple-400" />
          </div>
          <p className="text-2xl font-black text-purple-400 font-mono">{zones.length}</p>
          <p className="text-[11px] text-slate-400">Geofenced work sites</p>
        </div>

      </div>

      {/* Navigation Tabs Bar */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-1.5 flex flex-wrap items-center justify-between gap-2 shadow-md">
        <div className="flex items-center gap-1">
          <button
            onClick={() => setActiveTab('map')}
            className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition-all ${
              activeTab === 'map'
                ? 'bg-emerald-500 text-slate-950 shadow-md'
                : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800'
            }`}
          >
            <MapPin className="w-4 h-4" />
            Live Tracking Map
          </button>

          <button
            onClick={() => setActiveTab('roster')}
            className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition-all ${
              activeTab === 'roster'
                ? 'bg-emerald-500 text-slate-950 shadow-md'
                : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800'
            }`}
          >
            <Users className="w-4 h-4" />
            Staff Roster ({staffList.length})
          </button>

          <button
            onClick={() => setActiveTab('reports')}
            className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition-all ${
              activeTab === 'reports'
                ? 'bg-emerald-500 text-slate-950 shadow-md'
                : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800'
            }`}
          >
            <BarChart3 className="w-4 h-4" />
            Attendance Analytics & Reports
          </button>

          <button
            onClick={() => setActiveTab('zones')}
            className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition-all ${
              activeTab === 'zones'
                ? 'bg-emerald-500 text-slate-950 shadow-md'
                : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800'
            }`}
          >
            <Layers className="w-4 h-4" />
            Geofence Configurator ({zones.length})
          </button>
        </div>

        {/* Quick Action Button depending on tab */}
        {activeTab === 'roster' && (
          <button
            onClick={() => setShowAddStaffModal(true)}
            className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-bold text-xs transition-all shadow-md"
          >
            <UserPlus className="w-3.5 h-3.5" />
            Add Staff Member
          </button>
        )}

        {activeTab === 'zones' && (
          <button
            onClick={() => setShowAddZoneModal(true)}
            className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-bold text-xs transition-all shadow-md"
          >
            <Plus className="w-3.5 h-3.5" />
            New Geofence Zone
          </button>
        )}

        {activeTab === 'reports' && (
          <div className="flex items-center gap-2">
            <button
              onClick={() => exportAttendanceToCSV(records)}
              className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 font-bold text-xs border border-slate-700 transition-all"
            >
              <Download className="w-3.5 h-3.5 text-emerald-400" />
              Export CSV
            </button>
            <button
              onClick={handleGenerateAiReport}
              disabled={isGeneratingAiReport}
              className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-gradient-to-r from-amber-500 to-emerald-400 text-slate-950 font-extrabold text-xs shadow-lg shadow-amber-500/10 transition-all hover:opacity-95 disabled:opacity-50"
            >
              <Sparkles className="w-3.5 h-3.5 text-slate-950 animate-spin-slow" />
              {isGeneratingAiReport ? 'Analyzing...' : 'AI Audit Report'}
            </button>
          </div>
        )}
      </div>

      {/* Tab 1: Live Team Tracking Map */}
      {activeTab === 'map' && (
        <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
          <div className="lg:col-span-3 space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-slate-100 flex items-center gap-2">
                <MapPin className="w-4 h-4 text-emerald-400" />
                Live Staff Field Map
              </h3>
              <p className="text-xs text-slate-400">
                Click on staff markers to view current location telemetry
              </p>
            </div>
            <MapView staffMembers={staffList} zones={zones} height="520px" />
          </div>

          <div className="lg:col-span-1 space-y-3">
            <h3 className="text-base font-bold text-slate-100 flex items-center gap-2">
              <Users className="w-4 h-4 text-blue-400" />
              Active Shift Roster
            </h3>

            <div className="bg-slate-900 border border-slate-800 rounded-2xl p-3 space-y-2.5 max-h-[520px] overflow-y-auto">
              {staffList.map((staff) => (
                <div
                  key={staff.id}
                  className="bg-slate-950 p-3 rounded-xl border border-slate-800/80 space-y-2 text-xs"
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <img
                        src={staff.avatarUrl}
                        alt={staff.name}
                        className="w-7 h-7 rounded-full object-cover border border-slate-700"
                      />
                      <div>
                        <p className="font-bold text-slate-200">{staff.name}</p>
                        <p className="text-[10px] text-slate-400">{staff.department}</p>
                      </div>
                    </div>
                    <span
                      className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                        staff.status === 'checked_in'
                          ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/30'
                          : staff.status === 'on_break'
                          ? 'bg-amber-500/10 text-amber-400 border border-amber-500/30'
                          : 'bg-slate-800 text-slate-400'
                      }`}
                    >
                      {staff.status === 'checked_in'
                        ? 'On Shift'
                        : staff.status === 'on_break'
                        ? 'On Break'
                        : 'Off Shift'}
                    </span>
                  </div>

                  {staff.currentCoords && (
                    <p className="text-[11px] text-slate-400 truncate flex items-center gap-1 pt-1 border-t border-slate-800/60">
                      📍 {staff.currentCoords.address}
                    </p>
                  )}

                  <div className="flex items-center justify-between pt-1">
                    {staff.status === 'checked_in' ? (
                      <button
                        onClick={() => onManagerCheckOutStaff(staff.id)}
                        className="text-[10px] font-bold text-rose-400 hover:underline"
                      >
                        Force Clock-Out
                      </button>
                    ) : (
                      <button
                        onClick={() => onManagerCheckInStaff(staff.id)}
                        className="text-[10px] font-bold text-emerald-400 hover:underline"
                      >
                        Manual Clock-In
                      </button>
                    )}
                    <span className="text-[10px] text-slate-500 font-mono">
                      Batt: {staff.batteryLevel || 90}%
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Tab 2: Staff Roster & Management */}
      {activeTab === 'roster' && (
        <div className="space-y-4">
          <div className="flex flex-col sm:flex-row items-center justify-between gap-3 bg-slate-900 p-4 rounded-2xl border border-slate-800">
            <div className="relative w-full sm:w-72">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
              <input
                type="text"
                placeholder="Search staff name or department..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full bg-slate-950 border border-slate-800 rounded-xl pl-9 pr-3 py-2 text-xs text-slate-200 focus:outline-none focus:border-emerald-500"
              />
            </div>

            <div className="flex items-center gap-2 w-full sm:w-auto">
              <Filter className="w-4 h-4 text-slate-400" />
              <select
                value={departmentFilter}
                onChange={(e) => setDepartmentFilter(e.target.value)}
                className="bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-slate-200 focus:outline-none cursor-pointer"
              >
                <option value="All">All Departments</option>
                <option value="Field Engineering">Field Engineering</option>
                <option value="Logistics">Logistics</option>
                <option value="Quality Inspection">Quality Inspection</option>
                <option value="Operations & HR">Operations & HR</option>
              </select>
            </div>
          </div>

          <div className="bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden shadow-xl">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs text-slate-300">
                <thead className="bg-slate-950 text-slate-400 uppercase font-semibold border-b border-slate-800 text-[10px]">
                  <tr>
                    <th className="p-4">Employee</th>
                    <th className="p-4">Department</th>
                    <th className="p-4">Status</th>
                    <th className="p-4">Assigned Geofence</th>
                    <th className="p-4">Contact Phone</th>
                    <th className="p-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800">
                  {filteredStaff.map((staff) => {
                    const zone = zones.find((z) => z.id === staff.assignedZoneId);
                    return (
                      <tr key={staff.id} className="hover:bg-slate-850/50 transition-all">
                        <td className="p-4">
                          <div className="flex items-center gap-3">
                            <img
                              src={staff.avatarUrl}
                              alt={staff.name}
                              className="w-8 h-8 rounded-full object-cover border border-slate-700"
                            />
                            <div>
                              <p className="font-bold text-slate-100">{staff.name}</p>
                              <p className="text-[10px] text-slate-400">{staff.email}</p>
                            </div>
                          </div>
                        </td>
                        <td className="p-4 font-medium text-slate-300">{staff.department}</td>
                        <td className="p-4">
                          <span
                            className={`px-2.5 py-1 rounded-full text-[10px] font-bold border ${
                              staff.status === 'checked_in'
                                ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/30'
                                : staff.status === 'on_break'
                                ? 'bg-amber-500/10 text-amber-400 border-amber-500/30'
                                : 'bg-slate-800 text-slate-400 border-slate-700'
                            }`}
                          >
                            {staff.status === 'checked_in'
                              ? 'On Shift'
                              : staff.status === 'on_break'
                              ? 'On Break'
                              : 'Checked Out'}
                          </span>
                        </td>
                        <td className="p-4 text-slate-300">{zone ? zone.name : 'Corporate HQ'}</td>
                        <td className="p-4 font-mono text-slate-400">{staff.phone}</td>
                        <td className="p-4 text-right">
                          {staff.status === 'checked_in' ? (
                            <button
                              onClick={() => onManagerCheckOutStaff(staff.id)}
                              className="px-3 py-1 rounded-lg bg-rose-500/10 text-rose-400 hover:bg-rose-500/20 font-semibold border border-rose-500/30 transition-all"
                            >
                              Clock Out
                            </button>
                          ) : (
                            <button
                              onClick={() => onManagerCheckInStaff(staff.id)}
                              className="px-3 py-1 rounded-lg bg-emerald-500/10 text-emerald-400 hover:bg-emerald-500/20 font-semibold border border-emerald-500/30 transition-all"
                            >
                              Clock In
                            </button>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* Tab 3: Attendance Analytics & Automated Reports */}
      {activeTab === 'reports' && (
        <div className="space-y-6">
          
          {/* Charts Row */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            
            {/* Daily Attendance Breakdown Bar Chart */}
            <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 shadow-xl space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-sm font-bold text-slate-100">Daily Attendance & Punctuality</h3>
                  <p className="text-xs text-slate-400">On Time vs Late arrivals over current week</p>
                </div>
                <TrendingUp className="w-4 h-4 text-emerald-400" />
              </div>

              <div className="h-64 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={dailyChartData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#334155" opacity={0.5} />
                    <XAxis dataKey="day" stroke="#94a3b8" fontSize={12} />
                    <YAxis stroke="#94a3b8" fontSize={12} />
                    <Tooltip
                      contentStyle={{ backgroundColor: '#0f172a', borderColor: '#334155', borderRadius: '12px' }}
                    />
                    <Bar dataKey="onTime" name="On Time" fill="#10b981" radius={[4, 4, 0, 0]} />
                    <Bar dataKey="late" name="Late Arrival" fill="#f43f5e" radius={[4, 4, 0, 0]} />
                    <Bar dataKey="remote" name="Remote/Field" fill="#3b82f6" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            {/* Shift Hours by Department Pie Chart */}
            <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 shadow-xl space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-sm font-bold text-slate-100">Department Hours Distribution</h3>
                  <p className="text-xs text-slate-400">Total productive shift hours by team</p>
                </div>
                <Briefcase className="w-4 h-4 text-blue-400" />
              </div>

              <div className="h-64 w-full flex items-center justify-center">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={deptHoursData}
                      cx="50%"
                      cy="50%"
                      innerRadius={60}
                      outerRadius={85}
                      paddingAngle={5}
                      dataKey="value"
                    >
                      {deptHoursData.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={entry.color} />
                      ))}
                    </Pie>
                    <Tooltip
                      contentStyle={{ backgroundColor: '#0f172a', borderColor: '#334155', borderRadius: '12px' }}
                    />
                  </PieChart>
                </ResponsiveContainer>
              </div>

              <div className="flex flex-wrap items-center justify-center gap-4 text-xs">
                {deptHoursData.map((d) => (
                  <span key={d.name} className="flex items-center gap-1.5 text-slate-300">
                    <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: d.color }} />
                    {d.name} ({d.value}h)
                  </span>
                ))}
              </div>
            </div>

          </div>

          {/* Attendance History Records Master Table */}
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 space-y-4 shadow-xl">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-base font-bold text-slate-100">Attendance Log Master Table</h3>
                <p className="text-xs text-slate-400">Detailed record of staff check-ins, geofence status, and attached notes</p>
              </div>
              <button
                onClick={() => exportAttendanceToCSV(records)}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold border border-slate-700"
              >
                <Download className="w-3.5 h-3.5 text-emerald-400" />
                Download CSV Report
              </button>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs text-slate-300">
                <thead className="bg-slate-950 text-slate-400 uppercase font-semibold border-b border-slate-800 text-[10px]">
                  <tr>
                    <th className="p-3">Staff Name</th>
                    <th className="p-3">Department</th>
                    <th className="p-3">Date</th>
                    <th className="p-3">Check In / Out</th>
                    <th className="p-3">Geofence Status</th>
                    <th className="p-3">Hours</th>
                    <th className="p-3">Punctuality</th>
                    <th className="p-3">Work Note</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/80">
                  {records.map((r) => (
                    <tr key={r.id} className="hover:bg-slate-850/50">
                      <td className="p-3 font-bold text-slate-200">{r.staffName}</td>
                      <td className="p-3 text-slate-400">{r.department}</td>
                      <td className="p-3 text-slate-300 font-mono text-[11px]">{formatDate(r.checkInTime)}</td>
                      <td className="p-3 text-slate-300 font-mono text-[11px]">
                        {formatTime(r.checkInTime)} - {r.checkOutTime ? formatTime(r.checkOutTime) : 'Active'}
                      </td>
                      <td className="p-3">
                        <span
                          className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${
                            r.geofenceStatus === 'On-Site'
                              ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/30'
                              : 'bg-rose-500/10 text-rose-400 border-rose-500/30'
                          }`}
                        >
                          {r.geofenceStatus}
                        </span>
                      </td>
                      <td className="p-3 font-bold font-mono text-slate-200">{r.totalHours}h</td>
                      <td className="p-3">
                        <span
                          className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                            r.status === 'On Time'
                              ? 'text-emerald-400'
                              : r.status === 'Late'
                              ? 'text-rose-400'
                              : 'text-amber-400'
                          }`}
                        >
                          {r.status}
                        </span>
                      </td>
                      <td className="p-3 text-slate-400 italic max-w-xs truncate">
                        {r.workNote || '--'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

        </div>
      )}

      {/* Tab 4: Geofence Zone Manager */}
      {activeTab === 'zones' && (
        <div className="space-y-6">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-base font-bold text-slate-100 flex items-center gap-2">
                <Layers className="w-4 h-4 text-purple-400" />
                Active Company Geofence Zones
              </h3>
              <p className="text-xs text-slate-400">
                Staff check-ins are automatically validated against these designated perimeter radius boundaries
              </p>
            </div>
            <button
              onClick={() => setShowAddZoneModal(true)}
              className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-bold text-xs shadow-md"
            >
              <Plus className="w-4 h-4" />
              Add Geofence Zone
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {zones.map((zone) => (
              <div
                key={zone.id}
                className="bg-slate-900 border border-slate-800 rounded-2xl p-5 space-y-3 shadow-lg relative overflow-hidden"
              >
                <div className="flex items-start justify-between">
                  <div className="flex items-center gap-3">
                    <div
                      className="w-10 h-10 rounded-xl flex items-center justify-center text-slate-950 font-bold"
                      style={{ backgroundColor: zone.color || '#3b82f6' }}
                    >
                      <MapPin className="w-5 h-5 text-slate-950" />
                    </div>
                    <div>
                      <h4 className="font-bold text-slate-100">{zone.name}</h4>
                      <p className="text-xs text-slate-400">{zone.department}</p>
                    </div>
                  </div>

                  <button
                    onClick={() => onToggleZoneActive(zone.id)}
                    className={`px-3 py-1 rounded-full text-xs font-bold border transition-all ${
                      zone.isActive
                        ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/30'
                        : 'bg-slate-800 text-slate-500 border-slate-700'
                    }`}
                  >
                    {zone.isActive ? 'Active Zone' : 'Disabled'}
                  </button>
                </div>

                <div className="bg-slate-950 p-3 rounded-xl border border-slate-800/80 text-xs space-y-1 text-slate-300">
                  <p className="truncate">📍 {zone.address}</p>
                  <p className="flex justify-between text-slate-400 pt-1">
                    <span>Validation Radius:</span>
                    <span className="font-bold text-emerald-400 font-mono">{zone.radiusMeters} meters</span>
                  </p>
                  <p className="flex justify-between text-slate-400">
                    <span>Coordinates:</span>
                    <span className="font-mono text-[10px] text-slate-300">
                      {zone.lat.toFixed(4)}, {zone.lng.toFixed(4)}
                    </span>
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* AI Report Executive Modal */}
      {showAiReportModal && aiReport && (
        <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-md flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl max-w-2xl w-full p-6 shadow-2xl space-y-5 max-h-[85vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <div className="flex items-center gap-2">
                <Sparkles className="w-5 h-5 text-amber-400" />
                <h3 className="text-base font-bold text-slate-100">{aiReport.title}</h3>
              </div>
              <button
                onClick={() => setShowAiReportModal(false)}
                className="text-slate-400 hover:text-slate-200 text-sm font-bold"
              >
                ✕
              </button>
            </div>

            <div className="space-y-4 text-xs text-slate-300">
              <div className="bg-slate-950 p-4 rounded-xl border border-slate-800 space-y-2">
                <h4 className="font-bold text-emerald-400 text-xs uppercase tracking-wider">Executive Summary</h4>
                <p className="leading-relaxed text-slate-200">{aiReport.executiveSummary}</p>
              </div>

              <div className="space-y-2">
                <h4 className="font-bold text-slate-200 text-xs uppercase tracking-wider">Key Performance Highlights</h4>
                <ul className="space-y-1.5">
                  {aiReport.highlights.map((h, i) => (
                    <li key={i} className="flex items-start gap-2 bg-slate-950/60 p-2.5 rounded-lg border border-slate-800/80">
                      <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                      <span>{h}</span>
                    </li>
                  ))}
                </ul>
              </div>

              {aiReport.anomalies.length > 0 && (
                <div className="space-y-2">
                  <h4 className="font-bold text-rose-400 text-xs uppercase tracking-wider">Flagged Anomaly Warnings</h4>
                  <ul className="space-y-1.5">
                    {aiReport.anomalies.map((a, i) => (
                      <li key={i} className="flex items-start gap-2 bg-rose-500/10 p-2.5 rounded-lg border border-rose-500/20 text-rose-200">
                        <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
                        <span>{a}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              <div className="space-y-2">
                <h4 className="font-bold text-blue-400 text-xs uppercase tracking-wider">Manager Recommendations</h4>
                <ul className="space-y-1.5">
                  {aiReport.recommendations.map((r, i) => (
                    <li key={i} className="flex items-start gap-2 bg-blue-500/10 p-2.5 rounded-lg border border-blue-500/20 text-blue-200">
                      <Sparkles className="w-4 h-4 text-blue-400 shrink-0 mt-0.5" />
                      <span>{r}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>

            <div className="pt-3 border-t border-slate-800 flex items-center justify-between">
              <span className="text-[10px] text-slate-500 font-mono">Generated: {aiReport.generatedAt}</span>
              <button
                onClick={() => window.print()}
                className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 font-bold text-xs flex items-center gap-1.5"
              >
                <Printer className="w-3.5 h-3.5" />
                Print / Save PDF
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Add Staff Modal */}
      {showAddStaffModal && (
        <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4">
          <form onSubmit={handleCreateStaffSubmit} className="bg-slate-900 border border-slate-800 rounded-2xl max-w-md w-full p-6 shadow-2xl space-y-4">
            <h3 className="text-base font-bold text-slate-100 flex items-center gap-2">
              <UserPlus className="w-5 h-5 text-blue-400" />
              Register New Employee
            </h3>

            <div className="space-y-3 text-xs">
              <div>
                <label className="text-slate-300 font-semibold block mb-1">Full Name</label>
                <input
                  type="text"
                  required
                  value={newStaffName}
                  onChange={(e) => setNewStaffName(e.target.value)}
                  placeholder="e.g. Jordan Smith"
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl p-2.5 text-slate-200 focus:outline-none focus:border-blue-500"
                />
              </div>

              <div>
                <label className="text-slate-300 font-semibold block mb-1">Company Email</label>
                <input
                  type="email"
                  required
                  value={newStaffEmail}
                  onChange={(e) => setNewStaffEmail(e.target.value)}
                  placeholder="jordan.s@company.com"
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl p-2.5 text-slate-200 focus:outline-none focus:border-blue-500"
                />
              </div>

              <div>
                <label className="text-slate-300 font-semibold block mb-1">Department</label>
                <select
                  value={newStaffDept}
                  onChange={(e) => setNewStaffDept(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl p-2.5 text-slate-200 focus:outline-none"
                >
                  <option value="Field Engineering">Field Engineering</option>
                  <option value="Logistics">Logistics</option>
                  <option value="Quality Inspection">Quality Inspection</option>
                  <option value="Operations & HR">Operations & HR</option>
                </select>
              </div>
            </div>

            <div className="pt-2 flex items-center gap-3">
              <button
                type="button"
                onClick={() => setShowAddStaffModal(false)}
                className="w-1/2 py-2.5 rounded-xl bg-slate-800 text-slate-300 font-semibold text-xs"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="w-1/2 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-bold text-xs shadow-md"
              >
                Create Account
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Add Zone Modal */}
      {showAddZoneModal && (
        <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4">
          <form onSubmit={handleCreateZoneSubmit} className="bg-slate-900 border border-slate-800 rounded-2xl max-w-md w-full p-6 shadow-2xl space-y-4">
            <h3 className="text-base font-bold text-slate-100 flex items-center gap-2">
              <Plus className="w-5 h-5 text-blue-400" />
              Configure Geofence Perimeter
            </h3>

            <div className="space-y-3 text-xs">
              <div>
                <label className="text-slate-300 font-semibold block mb-1">Zone Name</label>
                <input
                  type="text"
                  required
                  value={newZoneName}
                  onChange={(e) => setNewZoneName(e.target.value)}
                  placeholder="e.g. Eastside Distribution Hub"
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl p-2.5 text-slate-200 focus:outline-none focus:border-blue-500"
                />
              </div>

              <div>
                <label className="text-slate-300 font-semibold block mb-1">Street Address</label>
                <input
                  type="text"
                  required
                  value={newZoneAddress}
                  onChange={(e) => setNewZoneAddress(e.target.value)}
                  placeholder="e.g. 1400 Bay St, San Francisco, CA"
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl p-2.5 text-slate-200 focus:outline-none focus:border-blue-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="text-slate-300 font-semibold block mb-1">Latitude</label>
                  <input
                    type="number"
                    step="0.0001"
                    required
                    value={newZoneLat}
                    onChange={(e) => setNewZoneLat(Number(e.target.value))}
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl p-2.5 text-slate-200 font-mono focus:outline-none"
                  />
                </div>
                <div>
                  <label className="text-slate-300 font-semibold block mb-1">Longitude</label>
                  <input
                    type="number"
                    step="0.0001"
                    required
                    value={newZoneLng}
                    onChange={(e) => setNewZoneLng(Number(e.target.value))}
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl p-2.5 text-slate-200 font-mono focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="text-slate-300 font-semibold flex justify-between mb-1">
                  <span>Geofence Radius (Meters)</span>
                  <span className="text-emerald-400 font-bold">{newZoneRadius}m</span>
                </label>
                <input
                  type="range"
                  min="50"
                  max="1000"
                  step="25"
                  value={newZoneRadius}
                  onChange={(e) => setNewZoneRadius(Number(e.target.value))}
                  className="w-full accent-emerald-500 cursor-pointer"
                />
              </div>
            </div>

            <div className="pt-2 flex items-center gap-3">
              <button
                type="button"
                onClick={() => setShowAddZoneModal(false)}
                className="w-1/2 py-2.5 rounded-xl bg-slate-800 text-slate-300 font-semibold text-xs"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="w-1/2 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-bold text-xs shadow-md"
              >
                Save Geofence Zone
              </button>
            </div>
          </form>
        </div>
      )}

    </div>
  );
};
