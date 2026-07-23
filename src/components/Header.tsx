import React from 'react';
import {
  MapPin,
  ShieldCheck,
  UserCheck,
  Building2,
  RefreshCw,
  Compass,
  Play,
  Square,
  Sparkles,
  Users
} from 'lucide-react';
import { StaffMember, StaffRole } from '../types';

interface HeaderProps {
  currentRole: StaffRole;
  onRoleChange: (role: StaffRole) => void;
  selectedStaff: StaffMember;
  staffList: StaffMember[];
  onStaffChange: (staff: StaffMember) => void;
  isGpsSimulating: boolean;
  onToggleGpsSimulation: () => void;
  onResetData: () => void;
}

export const Header: React.FC<HeaderProps> = ({
  currentRole,
  onRoleChange,
  selectedStaff,
  staffList,
  onStaffChange,
  isGpsSimulating,
  onToggleGpsSimulation,
  onResetData,
}) => {
  return (
    <header className="bg-slate-900 border-b border-slate-800 text-slate-100 sticky top-0 z-30 shadow-md">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3">
        <div className="flex flex-col md:flex-row items-center justify-between gap-3">
          
          {/* Logo & App Branding */}
          <div className="flex items-center gap-3 w-full md:w-auto justify-between md:justify-start">
            <div className="flex items-center gap-2.5">
              <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-emerald-500 to-teal-400 p-0.5 shadow-lg shadow-emerald-500/20">
                <div className="w-full h-full bg-slate-900 rounded-[10px] flex items-center justify-center text-emerald-400">
                  <Compass className="w-5 h-5 animate-pulse" />
                </div>
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h1 className="text-base font-bold tracking-tight text-slate-100 font-sans">
                    GeoAttendance <span className="text-emerald-400 font-extrabold text-xs uppercase tracking-wider px-1.5 py-0.5 rounded bg-emerald-500/10 border border-emerald-500/20">PRO</span>
                  </h1>
                </div>
                <p className="text-xs text-slate-400">Real-Time Staff Check-In & GPS Tracker</p>
              </div>
            </div>

            {/* Mobile View Switcher */}
            <div className="flex md:hidden items-center bg-slate-800 p-1 rounded-xl border border-slate-700">
              <button
                onClick={() => onRoleChange('staff')}
                className={`px-3 py-1 text-xs font-semibold rounded-lg transition-all ${
                  currentRole === 'staff'
                    ? 'bg-emerald-500 text-slate-950 shadow-sm'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                Staff
              </button>
              <button
                onClick={() => onRoleChange('manager')}
                className={`px-3 py-1 text-xs font-semibold rounded-lg transition-all ${
                  currentRole === 'manager'
                    ? 'bg-blue-500 text-slate-950 shadow-sm'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                Manager
              </button>
            </div>
          </div>

          {/* Controls & Active User Selection */}
          <div className="flex flex-wrap items-center gap-2.5 w-full md:w-auto justify-end">
            
            {/* GPS Simulation Toggle */}
            <button
              onClick={onToggleGpsSimulation}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold border transition-all ${
                isGpsSimulating
                  ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/50 animate-pulse'
                  : 'bg-slate-800/80 text-slate-300 border-slate-700 hover:bg-slate-700'
              }`}
              title="Simulates real-time GPS coordinates walking movement for field testing"
            >
              {isGpsSimulating ? (
                <>
                  <Square className="w-3.5 h-3.5 text-emerald-400 fill-emerald-400" />
                  <span>GPS Tracking Active</span>
                </>
              ) : (
                <>
                  <Play className="w-3.5 h-3.5 text-emerald-400" />
                  <span>Simulate Movement</span>
                </>
              )}
            </button>

            {/* Selected User Selector */}
            <div className="flex items-center gap-2 bg-slate-800/90 px-2.5 py-1 rounded-xl border border-slate-700">
              <img
                src={selectedStaff.avatarUrl}
                alt={selectedStaff.name}
                className="w-6 h-6 rounded-full object-cover border border-slate-600"
              />
              <select
                value={selectedStaff.id}
                onChange={(e) => {
                  const found = staffList.find((s) => s.id === e.target.value);
                  if (found) {
                    onStaffChange(found);
                    if (found.role === 'manager' && currentRole !== 'manager') {
                      onRoleChange('manager');
                    } else if (found.role === 'staff' && currentRole !== 'staff') {
                      onRoleChange('staff');
                    }
                  }
                }}
                className="bg-transparent text-xs font-semibold text-slate-200 focus:outline-none cursor-pointer pr-1"
              >
                {staffList.map((s) => (
                  <option key={s.id} value={s.id} className="bg-slate-900 text-slate-200">
                    {s.name} ({s.role === 'manager' ? 'Manager' : s.department})
                  </option>
                ))}
              </select>
            </div>

            {/* Desktop Role View Switcher */}
            <div className="hidden md:flex items-center bg-slate-800 p-1 rounded-xl border border-slate-700">
              <button
                onClick={() => onRoleChange('staff')}
                className={`flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold rounded-lg transition-all ${
                  currentRole === 'staff'
                    ? 'bg-emerald-500 text-slate-950 shadow-md font-bold'
                    : 'text-slate-300 hover:text-slate-100'
                }`}
              >
                <UserCheck className="w-3.5 h-3.5" />
                Staff View
              </button>
              <button
                onClick={() => onRoleChange('manager')}
                className={`flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold rounded-lg transition-all ${
                  currentRole === 'manager'
                    ? 'bg-blue-500 text-slate-950 shadow-md font-bold'
                    : 'text-slate-300 hover:text-slate-100'
                }`}
              >
                <Building2 className="w-3.5 h-3.5" />
                Manager Dashboard
              </button>
            </div>

            {/* Reset Data Button */}
            <button
              onClick={onResetData}
              className="p-2 rounded-xl bg-slate-800 text-slate-400 hover:text-slate-200 hover:bg-slate-700 border border-slate-700/80 transition-all"
              title="Reset Demo Data"
            >
              <RefreshCw className="w-3.5 h-3.5" />
            </button>
          </div>

        </div>
      </div>
    </header>
  );
};
