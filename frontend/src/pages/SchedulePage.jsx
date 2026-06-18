import { useState, useEffect } from 'react';
import { api } from '../lib/api';
import Layout from '../components/Layout';
import { PageLoading } from '../components/ui/Loading';
import { ErrorState } from '../components/ui/EmptyState';
import { StatusBadge } from '../components/ui/Badge';
import { ChevronLeft, ChevronRight, Calendar, Clock } from 'lucide-react';

const HOURS = Array.from({ length: 10 }, (_, i) => i + 8); // 8am - 5pm
const PROVIDERS = [
  { id: 2, name: 'Dr. Sarah Chen', color: 'bg-blue-100 border-blue-300 text-blue-800' },
  { id: 3, name: 'Dr. Marcus Webb', color: 'bg-violet-100 border-violet-300 text-violet-800' },
  { id: 4, name: 'Dr. Priya Patel', color: 'bg-emerald-100 border-emerald-300 text-emerald-800' },
];

function addDays(date, n) {
  const d = new Date(date);
  d.setDate(d.getDate() + n);
  return d;
}

function toISO(date) {
  return date.toISOString().slice(0, 10);
}

function formatTime(time) {
  if (!time) return '';
  const [h, m] = time.split(':').map(Number);
  return `${h % 12 || 12}:${m.toString().padStart(2, '0')} ${h >= 12 ? 'PM' : 'AM'}`;
}

function getDayLabel(date) {
  const today = toISO(new Date());
  const iso = toISO(date);
  if (iso === today) return 'Today';
  if (iso === toISO(addDays(new Date(), 1))) return 'Tomorrow';
  return date.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' });
}

function timeToMinutes(time) {
  const [h, m] = time.split(':').map(Number);
  return h * 60 + m;
}

function AppointmentBlock({ appt, providerColor }) {
  const startMin = timeToMinutes(appt.time);
  const startRelative = startMin - 8 * 60;
  const topPct = (startRelative / (10 * 60)) * 100;
  const heightPct = (30 / (10 * 60)) * 100;

  return (
    <div
      className={`absolute left-1 right-1 rounded border ${providerColor} px-1.5 py-1 text-xs overflow-hidden z-10`}
      style={{ top: `${topPct}%`, height: `${heightPct}%`, minHeight: '28px' }}
      title={`${appt.patient_name} - ${appt.notes || ''}`}
    >
      <p className="font-semibold truncate leading-tight">{formatTime(appt.time)}</p>
      <p className="truncate leading-tight opacity-80">{appt.patient_name}</p>
    </div>
  );
}

export default function SchedulePage() {
  const [view, setView] = useState('week'); // 'day' | 'week'
  const [currentDate, setCurrentDate] = useState(new Date());
  const [appointments, setAppointments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  function getWeekStart(date) {
    const d = new Date(date);
    const day = d.getDay();
    d.setDate(d.getDate() - day + (day === 0 ? -6 : 1)); // Monday
    return d;
  }

  const weekStart = getWeekStart(currentDate);
  const weekDays = view === 'week'
    ? Array.from({ length: 5 }, (_, i) => addDays(weekStart, i))
    : [currentDate];

  function load() {
    setLoading(true);
    setError(null);
    const startDate = toISO(weekDays[0]);
    const endDate = toISO(weekDays[weekDays.length - 1]);
    api.get(`/appointments?startDate=${startDate}&endDate=${endDate}`)
      .then(res => setAppointments(res.data.filter(a => a.status !== 'cancelled')))
      .catch(err => setError(err.message))
      .finally(() => setLoading(false));
  }

  useEffect(() => { load(); }, [toISO(weekStart), view]);

  function navigate(dir) {
    if (view === 'week') {
      setCurrentDate(d => addDays(d, dir * 7));
    } else {
      setCurrentDate(d => addDays(d, dir));
    }
  }

  function goToday() {
    setCurrentDate(new Date());
  }

  const today = toISO(new Date());

  function getApptsByDay(dayIso, providerId) {
    return appointments.filter(a => a.date === dayIso && a.provider_id === providerId);
  }

  const headerLabel = view === 'week'
    ? `${weekDays[0].toLocaleDateString('en-US', { month: 'short', day: 'numeric' })} – ${weekDays[4].toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}`
    : currentDate.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' });

  return (
    <Layout>
      <div className="mb-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <h1 className="text-2xl font-bold text-gray-900">Schedule</h1>
          <div className="flex items-center gap-2">
            {/* View Toggle */}
            <div className="flex bg-gray-100 p-1 rounded-lg gap-1">
              <button
                onClick={() => setView('week')}
                className={`px-3 py-1.5 text-sm font-medium rounded-md transition-all duration-150
                  ${view === 'week' ? 'bg-white text-gray-900 shadow-sm' : 'text-gray-500 hover:text-gray-700'}`}
              >
                Week
              </button>
              <button
                onClick={() => setView('day')}
                className={`px-3 py-1.5 text-sm font-medium rounded-md transition-all duration-150
                  ${view === 'day' ? 'bg-white text-gray-900 shadow-sm' : 'text-gray-500 hover:text-gray-700'}`}
              >
                Day
              </button>
            </div>
          </div>
        </div>

        {/* Navigation */}
        <div className="flex items-center justify-between mt-4">
          <div className="flex items-center gap-2">
            <button onClick={() => navigate(-1)} className="btn-secondary p-2">
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button onClick={() => navigate(1)} className="btn-secondary p-2">
              <ChevronRight className="w-4 h-4" />
            </button>
            <button onClick={goToday} className="btn-secondary text-sm px-3 py-2">Today</button>
            <span className="text-base font-semibold text-gray-900 ml-2">{headerLabel}</span>
          </div>
          <div className="hidden md:flex items-center gap-3">
            {PROVIDERS.map(p => (
              <div key={p.id} className="flex items-center gap-1.5">
                <div className={`w-3 h-3 rounded-sm border ${p.color}`} />
                <span className="text-xs text-gray-500">{p.name}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {loading && <PageLoading />}
      {!loading && error && <ErrorState message={error} onRetry={load} />}

      {!loading && !error && (
        <div className="card overflow-hidden">
          {/* Calendar Grid */}
          <div className="overflow-x-auto">
            <div style={{ minWidth: view === 'week' ? '700px' : '400px' }}>
              {/* Header row */}
              <div className="flex border-b border-gray-200 bg-gray-50">
                <div className="w-16 flex-shrink-0 border-r border-gray-200" />
                {weekDays.map(d => {
                  const iso = toISO(d);
                  const isToday = iso === today;
                  return (
                    <div key={iso} className={`flex-1 py-3 px-2 text-center border-r border-gray-100 last:border-r-0 ${isToday ? 'bg-primary-50' : ''}`}>
                      <p className="text-xs font-medium text-gray-500 uppercase tracking-wide">
                        {d.toLocaleDateString('en-US', { weekday: 'short' })}
                      </p>
                      <p className={`text-lg font-bold mt-0.5 ${isToday ? 'text-primary-600' : 'text-gray-900'}`}>
                        {d.getDate()}
                      </p>
                      <p className="text-xs text-gray-400">
                        {getApptsByDay(iso, undefined)?.length > 0
                          ? `${appointments.filter(a => a.date === iso).length} appt${appointments.filter(a => a.date === iso).length !== 1 ? 's' : ''}`
                          : '—'}
                      </p>
                    </div>
                  );
                })}
              </div>

              {/* Body */}
              <div className="flex">
                {/* Time Labels */}
                <div className="w-16 flex-shrink-0 border-r border-gray-200">
                  <div style={{ height: `${HOURS.length * 60}px` }} className="relative">
                    {HOURS.map((h, i) => (
                      <div
                        key={h}
                        className="absolute w-full pr-2 text-right"
                        style={{ top: `${i * 60}px` }}
                      >
                        <span className="text-xs text-gray-400 -mt-2 block">
                          {h % 12 || 12}{h < 12 ? 'am' : 'pm'}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Day Columns */}
                {weekDays.map(d => {
                  const iso = toISO(d);
                  const isToday = iso === today;
                  return (
                    <div key={iso} className={`flex-1 border-r border-gray-100 last:border-r-0 ${isToday ? 'bg-primary-50/20' : ''}`}>
                      <div style={{ height: `${HOURS.length * 60}px` }} className="relative">
                        {/* Hour grid lines */}
                        {HOURS.map((h, i) => (
                          <div
                            key={h}
                            className="absolute w-full border-t border-gray-100"
                            style={{ top: `${i * 60}px` }}
                          />
                        ))}
                        {/* Appointments */}
                        {PROVIDERS.map(provider => {
                          const dayAppts = getApptsByDay(iso, provider.id);
                          return dayAppts.map(appt => (
                            <AppointmentBlock
                              key={appt.id}
                              appt={appt}
                              providerColor={provider.color}
                            />
                          ));
                        })}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Day summary for single-day view */}
          {view === 'day' && (
            <div className="border-t border-gray-100 p-6">
              <h3 className="text-sm font-semibold text-gray-700 mb-3">
                {getDayLabel(currentDate)} — {appointments.filter(a => a.date === toISO(currentDate)).length} appointments
              </h3>
              <div className="space-y-2">
                {appointments
                  .filter(a => a.date === toISO(currentDate))
                  .sort((a, b) => a.time.localeCompare(b.time))
                  .map(a => {
                    const provider = PROVIDERS.find(p => p.id === a.provider_id);
                    return (
                      <div key={a.id} className="flex items-center gap-3 p-3 rounded-lg bg-gray-50">
                        <div className={`w-1 h-8 rounded-full flex-shrink-0 ${provider?.color?.split(' ')[0] || 'bg-gray-300'}`} />
                        <div className="flex items-center gap-2 text-sm">
                          <Clock className="w-3.5 h-3.5 text-gray-400" />
                          <span className="font-medium">{formatTime(a.time)}</span>
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-medium text-gray-900">{a.patient_name}</p>
                          <p className="text-xs text-gray-500">{a.provider_name}</p>
                        </div>
                        <StatusBadge status={a.status} />
                      </div>
                    );
                  })}
                {appointments.filter(a => a.date === toISO(currentDate)).length === 0 && (
                  <p className="text-sm text-gray-400 text-center py-4">No appointments scheduled</p>
                )}
              </div>
            </div>
          )}
        </div>
      )}
    </Layout>
  );
}
