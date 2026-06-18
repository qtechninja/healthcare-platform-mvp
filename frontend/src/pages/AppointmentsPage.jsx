import { useState, useEffect, useCallback } from 'react';
import { api } from '../lib/api';
import Layout from '../components/Layout';
import { Modal } from '../components/ui/Modal';
import { Input, Textarea, Select } from '../components/ui/Input';
import { PageLoading, LoadingSpinner } from '../components/ui/Loading';
import { EmptyState, ErrorState } from '../components/ui/EmptyState';
import { StatusBadge } from '../components/ui/Badge';
import { showToast } from '../components/ui/Toast';
import { Calendar, Plus, Trash2, Edit2, User, Clock, Filter } from 'lucide-react';

function formatTime(time) {
  if (!time) return '';
  const [h, m] = time.split(':').map(Number);
  return `${h % 12 || 12}:${m.toString().padStart(2, '0')} ${h >= 12 ? 'PM' : 'AM'}`;
}

function formatDate(d) {
  if (!d) return '—';
  return new Date(d + 'T00:00:00').toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' });
}

function AppointmentModal({ open, onClose, onSaved, appointment }) {
  const isEdit = !!appointment;
  const empty = { patientId: '', providerId: '', date: new Date().toISOString().slice(0, 10), time: '09:00', status: 'scheduled', notes: '' };
  const [form, setForm] = useState(empty);
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);
  const [patients, setPatients] = useState([]);
  const [providers, setProviders] = useState([]);

  useEffect(() => {
    if (open) {
      api.get('/patients').then(r => setPatients(r.data)).catch(() => {});
      // Use a fixed list of providers from the known users
      setProviders([
        { id: 2, name: 'Dr. Sarah Chen' },
        { id: 3, name: 'Dr. Marcus Webb' },
        { id: 4, name: 'Dr. Priya Patel' },
      ]);
      if (appointment) {
        setForm({
          patientId: appointment.patient_id,
          providerId: appointment.provider_id,
          date: appointment.date,
          time: appointment.time,
          status: appointment.status,
          notes: appointment.notes || '',
        });
      } else {
        setForm(empty);
      }
      setErrors({});
    }
  }, [open, appointment]);

  function validate() {
    const e = {};
    if (!form.patientId) e.patientId = 'Select a patient';
    if (!form.providerId) e.providerId = 'Select a provider';
    if (!form.date) e.date = 'Required';
    if (!form.time) e.time = 'Required';
    return e;
  }

  async function handleSubmit(e) {
    e.preventDefault();
    const errs = validate();
    if (Object.keys(errs).length) { setErrors(errs); return; }
    setSaving(true);
    try {
      let res;
      if (isEdit) {
        res = await api.put(`/appointments/${appointment.id}`, { ...form, patientId: Number(form.patientId), providerId: Number(form.providerId) });
        showToast('Appointment updated');
      } else {
        res = await api.post('/appointments', { ...form, patientId: Number(form.patientId), providerId: Number(form.providerId) });
        showToast('Appointment booked');
      }
      onSaved(res.data);
      onClose();
    } catch (err) {
      showToast(err.message || 'Failed to save', 'error');
    } finally {
      setSaving(false);
    }
  }

  const timeSlots = [];
  for (let h = 8; h <= 17; h++) {
    for (const m of ['00', '30']) {
      if (h === 17 && m === '30') continue;
      timeSlots.push(`${h.toString().padStart(2, '0')}:${m}`);
    }
  }

  return (
    <Modal open={open} onClose={onClose} title={isEdit ? 'Edit Appointment' : 'Book Appointment'} size="lg">
      <form onSubmit={handleSubmit} className="space-y-4" noValidate>
        <Select label="Patient" required value={form.patientId} error={errors.patientId}
          onChange={e => setForm(f => ({ ...f, patientId: e.target.value }))}>
          <option value="">Select a patient...</option>
          {patients.map(p => (
            <option key={p.id} value={p.id}>{p.first_name} {p.last_name}</option>
          ))}
        </Select>
        <Select label="Provider" required value={form.providerId} error={errors.providerId}
          onChange={e => setForm(f => ({ ...f, providerId: e.target.value }))}>
          <option value="">Select a provider...</option>
          {providers.map(p => (
            <option key={p.id} value={p.id}>{p.name}</option>
          ))}
        </Select>
        <div className="grid grid-cols-2 gap-4">
          <Input label="Date" type="date" required value={form.date} error={errors.date}
            onChange={e => setForm(f => ({ ...f, date: e.target.value }))}
            min={new Date().toISOString().slice(0, 10)} />
          <Select label="Time" required value={form.time} error={errors.time}
            onChange={e => setForm(f => ({ ...f, time: e.target.value }))}>
            {timeSlots.map(t => (
              <option key={t} value={t}>{formatTime(t)}</option>
            ))}
          </Select>
        </div>
        {isEdit && (
          <Select label="Status" value={form.status}
            onChange={e => setForm(f => ({ ...f, status: e.target.value }))}>
            <option value="scheduled">Scheduled</option>
            <option value="completed">Completed</option>
            <option value="cancelled">Cancelled</option>
            <option value="no-show">No Show</option>
          </Select>
        )}
        <Textarea label="Notes" value={form.notes}
          onChange={e => setForm(f => ({ ...f, notes: e.target.value }))}
          placeholder="Reason for visit, follow-up notes..." rows={3} />
        <div className="flex justify-end gap-3 pt-2">
          <button type="button" onClick={onClose} className="btn-secondary">Cancel</button>
          <button type="submit" disabled={saving} className="btn-primary">
            {saving ? <><LoadingSpinner size="sm" className="mr-2" />{isEdit ? 'Saving...' : 'Booking...'}</> : isEdit ? 'Save Changes' : 'Book Appointment'}
          </button>
        </div>
      </form>
    </Modal>
  );
}

export default function AppointmentsPage() {
  const [appointments, setAppointments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [filter, setFilter] = useState('all'); // all, today, upcoming, completed
  const [bookOpen, setBookOpen] = useState(false);
  const [editAppt, setEditAppt] = useState(null);

  const load = useCallback(() => {
    setLoading(true);
    setError(null);
    const today = new Date().toISOString().slice(0, 10);
    let url = '/appointments';
    if (filter === 'today') url += `?date=${today}`;
    else if (filter === 'upcoming') url += `?status=scheduled`;
    else if (filter === 'completed') url += `?status=completed`;
    api.get(url)
      .then(res => setAppointments(res.data))
      .catch(err => setError(err.message))
      .finally(() => setLoading(false));
  }, [filter]);

  useEffect(() => { load(); }, [load]);

  function handleSaved(appt) {
    setAppointments(prev => {
      const idx = prev.findIndex(a => a.id === appt.id);
      if (idx >= 0) {
        const next = [...prev];
        next[idx] = appt;
        return next;
      }
      return [appt, ...prev];
    });
  }

  async function handleDelete(id) {
    if (!confirm('Cancel this appointment?')) return;
    try {
      await api.delete(`/appointments/${id}`);
      setAppointments(prev => prev.filter(a => a.id !== id));
      showToast('Appointment cancelled');
    } catch (err) {
      showToast(err.message || 'Failed to cancel', 'error');
    }
  }

  const tabs = [
    { key: 'all', label: 'All' },
    { key: 'today', label: 'Today' },
    { key: 'upcoming', label: 'Upcoming' },
    { key: 'completed', label: 'Completed' },
  ];

  return (
    <Layout>
      <AppointmentModal
        open={bookOpen || !!editAppt}
        onClose={() => { setBookOpen(false); setEditAppt(null); }}
        onSaved={handleSaved}
        appointment={editAppt}
      />

      <div className="mb-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Appointments</h1>
          <p className="text-gray-500 text-sm mt-0.5">{appointments.length} appointment{appointments.length !== 1 ? 's' : ''}</p>
        </div>
        <button onClick={() => setBookOpen(true)} className="btn-primary gap-2 self-start sm:self-auto">
          <Plus className="w-4 h-4" />
          Book Appointment
        </button>
      </div>

      {/* Filter Tabs */}
      <div className="flex gap-1 mb-6 bg-gray-100 p-1 rounded-lg w-fit">
        {tabs.map(t => (
          <button
            key={t.key}
            onClick={() => setFilter(t.key)}
            className={`px-4 py-1.5 text-sm font-medium rounded-md transition-all duration-150
              ${filter === t.key ? 'bg-white text-gray-900 shadow-sm' : 'text-gray-500 hover:text-gray-700'}`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {loading && <PageLoading />}
      {!loading && error && <ErrorState message={error} onRetry={load} />}

      {!loading && !error && appointments.length === 0 && (
        <EmptyState
          icon={Calendar}
          title="No appointments found"
          message="There are no appointments in this view."
          action={
            <button onClick={() => setBookOpen(true)} className="btn-primary">
              <Plus className="w-4 h-4 mr-1.5" />Book Appointment
            </button>
          }
        />
      )}

      {!loading && !error && appointments.length > 0 && (
        <div className="card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-gray-50 border-b border-gray-200">
                  <th className="text-left px-6 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wide">Date & Time</th>
                  <th className="text-left px-6 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wide">Patient</th>
                  <th className="text-left px-6 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wide hidden md:table-cell">Provider</th>
                  <th className="text-left px-6 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wide hidden lg:table-cell">Notes</th>
                  <th className="text-left px-6 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wide">Status</th>
                  <th className="px-6 py-3" />
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {appointments.map(a => {
                  const isToday = a.date === new Date().toISOString().slice(0, 10);
                  return (
                    <tr key={a.id} className={`hover:bg-gray-50 transition-colors ${isToday ? 'bg-primary-50/30' : ''}`}>
                      <td className="px-6 py-4">
                        <p className="font-medium text-gray-900">{formatDate(a.date)}</p>
                        <p className="text-xs text-gray-500 flex items-center gap-1 mt-0.5">
                          <Clock className="w-3 h-3" />{formatTime(a.time)}
                        </p>
                        {isToday && <span className="text-xs font-medium text-primary-600">Today</span>}
                      </td>
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-2">
                          <div className="w-7 h-7 rounded-full bg-primary-100 flex items-center justify-center flex-shrink-0">
                            <User className="w-3.5 h-3.5 text-primary-600" />
                          </div>
                          <div>
                            <p className="font-medium text-gray-900">{a.patient_name}</p>
                            {a.patient_phone && <p className="text-xs text-gray-400">{a.patient_phone}</p>}
                          </div>
                        </div>
                      </td>
                      <td className="px-6 py-4 text-gray-600 hidden md:table-cell">{a.provider_name}</td>
                      <td className="px-6 py-4 hidden lg:table-cell">
                        <p className="text-gray-500 text-xs max-w-48 truncate">{a.notes || '—'}</p>
                      </td>
                      <td className="px-6 py-4">
                        <StatusBadge status={a.status} />
                      </td>
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-2 justify-end">
                          <button
                            onClick={() => setEditAppt(a)}
                            className="p-1.5 rounded-lg text-gray-400 hover:text-primary-600 hover:bg-primary-50 transition-colors"
                            title="Edit"
                          >
                            <Edit2 className="w-4 h-4" />
                          </button>
                          {a.status !== 'cancelled' && (
                            <button
                              onClick={() => handleDelete(a.id)}
                              className="p-1.5 rounded-lg text-gray-400 hover:text-red-600 hover:bg-red-50 transition-colors"
                              title="Cancel"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </Layout>
  );
}
