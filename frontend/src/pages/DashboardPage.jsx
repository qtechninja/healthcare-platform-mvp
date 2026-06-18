import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../lib/api';
import { useAuth } from '../context/AuthContext';
import Layout from '../components/Layout';
import { PageLoading } from '../components/ui/Loading';
import { ErrorState } from '../components/ui/EmptyState';
import { StatusBadge } from '../components/ui/Badge';
import { Users, Calendar, Clock, CheckCircle, TrendingUp, ArrowRight, Activity } from 'lucide-react';

function StatCard({ icon: Icon, label, value, color, sub }) {
  return (
    <div className="card card-body">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-sm font-medium text-gray-500">{label}</p>
          <p className="mt-1 text-3xl font-bold text-gray-900">{value ?? '—'}</p>
          {sub && <p className="mt-1 text-xs text-gray-400">{sub}</p>}
        </div>
        <div className={`w-12 h-12 rounded-xl flex items-center justify-center ${color}`}>
          <Icon className="w-6 h-6 text-white" />
        </div>
      </div>
    </div>
  );
}

function formatTime(time) {
  if (!time) return '';
  const [h, m] = time.split(':').map(Number);
  const period = h >= 12 ? 'PM' : 'AM';
  const hour = h % 12 || 12;
  return `${hour}:${m.toString().padStart(2, '0')} ${period}`;
}

function formatDate(dateStr) {
  if (!dateStr) return '';
  return new Date(dateStr + 'T00:00:00').toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}

export default function DashboardPage() {
  const { user } = useAuth();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  function load() {
    setLoading(true);
    setError(null);
    api.get('/dashboard/stats')
      .then(res => setData(res.data))
      .catch(err => setError(err.message))
      .finally(() => setLoading(false));
  }

  useEffect(() => { load(); }, []);

  const today = new Date().toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' });

  return (
    <Layout>
      {/* Header */}
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-gray-900">
          Good {new Date().getHours() < 12 ? 'morning' : new Date().getHours() < 17 ? 'afternoon' : 'evening'}, {user?.name?.split(' ')[0]}
        </h1>
        <p className="text-gray-500 mt-1">{today}</p>
      </div>

      {loading && <PageLoading />}
      {!loading && error && <ErrorState message={error} onRetry={load} />}

      {!loading && !error && data && (
        <div className="space-y-8">
          {/* Stats Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <StatCard
              icon={Users}
              label="Total Patients"
              value={data.stats.totalPatients}
              color="bg-primary-600"
              sub="Registered patients"
            />
            <StatCard
              icon={Calendar}
              label="Today's Appointments"
              value={data.stats.todayAppts}
              color="bg-emerald-600"
              sub="Active bookings today"
            />
            <StatCard
              icon={CheckCircle}
              label="Completed Today"
              value={data.stats.completedToday}
              color="bg-violet-600"
              sub="Seen this session"
            />
            <StatCard
              icon={Clock}
              label="Upcoming"
              value={data.stats.upcomingAppts}
              color="bg-amber-500"
              sub="Future scheduled"
            />
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Today's Schedule */}
            <div className="lg:col-span-2 card">
              <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100">
                <div className="flex items-center gap-2">
                  <Calendar className="w-5 h-5 text-primary-600" />
                  <h2 className="text-base font-semibold text-gray-900">Today's Schedule</h2>
                </div>
                <Link to="/appointments" className="text-sm text-primary-600 hover:text-primary-700 font-medium flex items-center gap-1 transition-colors">
                  View all <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>
              <div className="divide-y divide-gray-50">
                {data.todaySchedule.length === 0 && (
                  <div className="px-6 py-8 text-center text-sm text-gray-400">No appointments scheduled for today</div>
                )}
                {data.todaySchedule.map(appt => (
                  <div key={appt.id} className="flex items-center gap-4 px-6 py-3.5 hover:bg-gray-50 transition-colors">
                    <div className="text-right w-16 flex-shrink-0">
                      <span className="text-sm font-semibold text-gray-900">{formatTime(appt.time)}</span>
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-gray-900 truncate">{appt.patient_name}</p>
                      <p className="text-xs text-gray-500 truncate">{appt.provider_name}</p>
                    </div>
                    <StatusBadge status={appt.status} />
                  </div>
                ))}
              </div>
            </div>

            {/* Right Column */}
            <div className="space-y-6">
              {/* Recent Patients */}
              <div className="card">
                <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100">
                  <div className="flex items-center gap-2">
                    <Users className="w-5 h-5 text-primary-600" />
                    <h2 className="text-base font-semibold text-gray-900">Recent Patients</h2>
                  </div>
                  <Link to="/patients" className="text-sm text-primary-600 hover:text-primary-700 font-medium transition-colors">
                    All
                  </Link>
                </div>
                <div className="divide-y divide-gray-50">
                  {data.recentPatients.map(p => (
                    <Link
                      key={p.id}
                      to={`/patients/${p.id}`}
                      className="flex items-center gap-3 px-6 py-3 hover:bg-gray-50 transition-colors"
                    >
                      <div className="w-8 h-8 rounded-full bg-primary-100 flex items-center justify-center flex-shrink-0">
                        <span className="text-xs font-semibold text-primary-700">
                          {p.first_name[0]}{p.last_name[0]}
                        </span>
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium text-gray-900 truncate">{p.first_name} {p.last_name}</p>
                        <p className="text-xs text-gray-400">Added {formatDate(p.created_at?.slice(0, 10))}</p>
                      </div>
                      <ArrowRight className="w-3.5 h-3.5 text-gray-300" />
                    </Link>
                  ))}
                </div>
              </div>

              {/* Recent Activity */}
              <div className="card">
                <div className="flex items-center gap-2 px-6 py-4 border-b border-gray-100">
                  <Activity className="w-5 h-5 text-primary-600" />
                  <h2 className="text-base font-semibold text-gray-900">Audit Log</h2>
                </div>
                <div className="divide-y divide-gray-50">
                  {data.recentActivity.slice(0, 6).map(a => (
                    <div key={a.id} className="px-6 py-3">
                      <div className="flex items-center justify-between gap-2">
                        <p className="text-xs text-gray-700">
                          <span className="font-medium">{a.user_name || 'System'}</span>
                          {' '}
                          <span className={`font-medium ${a.action === 'DELETE' ? 'text-red-600' : a.action === 'CREATE' ? 'text-emerald-600' : 'text-gray-600'}`}>
                            {a.action.toLowerCase()}
                          </span>
                          {' '}{a.resource_type}
                        </p>
                      </div>
                      <p className="text-xs text-gray-400 mt-0.5">
                        {new Date(a.timestamp).toLocaleString('en-US', { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' })}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </Layout>
  );
}
