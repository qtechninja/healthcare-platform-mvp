import { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { api } from '../lib/api';
import Layout from '../components/Layout';
import { Modal } from '../components/ui/Modal';
import { Input, Textarea } from '../components/ui/Input';
import { PageLoading, LoadingSpinner } from '../components/ui/Loading';
import { ErrorState } from '../components/ui/EmptyState';
import { StatusBadge } from '../components/ui/Badge';
import { showToast } from '../components/ui/Toast';
import { ArrowLeft, Edit2, Trash2, User, Phone, Mail, Calendar, Shield, Clock } from 'lucide-react';

function calcAge(dob) {
  if (!dob) return '';
  const diff = Date.now() - new Date(dob + 'T00:00:00').getTime();
  return Math.floor(diff / (365.25 * 24 * 60 * 60 * 1000));
}

function formatDate(d) {
  if (!d) return '—';
  return new Date(d + 'T00:00:00').toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' });
}

function formatTime(time) {
  if (!time) return '';
  const [h, m] = time.split(':').map(Number);
  return `${h % 12 || 12}:${m.toString().padStart(2, '0')} ${h >= 12 ? 'PM' : 'AM'}`;
}

function EditModal({ open, onClose, patient, onSaved }) {
  const [form, setForm] = useState({});
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (patient) {
      setForm({
        firstName: patient.first_name,
        lastName: patient.last_name,
        dob: patient.dob,
        phone: patient.phone || '',
        email: patient.email || '',
        medicalHistory: patient.medical_history || '',
      });
    }
  }, [patient]);

  function validate() {
    const e = {};
    if (!form.firstName?.trim()) e.firstName = 'Required';
    if (!form.lastName?.trim()) e.lastName = 'Required';
    if (!form.dob) e.dob = 'Required';
    return e;
  }

  async function handleSubmit(e) {
    e.preventDefault();
    const errs = validate();
    if (Object.keys(errs).length) { setErrors(errs); return; }
    setSaving(true);
    try {
      const res = await api.put(`/patients/${patient.id}`, form);
      showToast('Patient record updated');
      onSaved(res.data);
      onClose();
    } catch (err) {
      showToast(err.message || 'Failed to update', 'error');
    } finally {
      setSaving(false);
    }
  }

  return (
    <Modal open={open} onClose={onClose} title="Edit Patient" size="lg">
      <form onSubmit={handleSubmit} className="space-y-4" noValidate>
        <div className="grid grid-cols-2 gap-4">
          <Input label="First Name" required value={form.firstName || ''} error={errors.firstName}
            onChange={e => setForm(f => ({ ...f, firstName: e.target.value }))} />
          <Input label="Last Name" required value={form.lastName || ''} error={errors.lastName}
            onChange={e => setForm(f => ({ ...f, lastName: e.target.value }))} />
        </div>
        <Input label="Date of Birth" type="date" required value={form.dob || ''} error={errors.dob}
          onChange={e => setForm(f => ({ ...f, dob: e.target.value }))}
          max={new Date().toISOString().slice(0, 10)} />
        <div className="grid grid-cols-2 gap-4">
          <Input label="Phone" value={form.phone || ''} onChange={e => setForm(f => ({ ...f, phone: e.target.value }))} />
          <Input label="Email" type="email" value={form.email || ''} onChange={e => setForm(f => ({ ...f, email: e.target.value }))} />
        </div>
        <Textarea label="Medical History" value={form.medicalHistory || ''}
          onChange={e => setForm(f => ({ ...f, medicalHistory: e.target.value }))}
          hint="Stored encrypted at rest" rows={5} />
        <div className="flex justify-end gap-3 pt-2">
          <button type="button" onClick={onClose} className="btn-secondary">Cancel</button>
          <button type="submit" disabled={saving} className="btn-primary">
            {saving ? <><LoadingSpinner size="sm" className="mr-2" />Saving...</> : 'Save Changes'}
          </button>
        </div>
      </form>
    </Modal>
  );
}

export default function PatientDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [patient, setPatient] = useState(null);
  const [appointments, setAppointments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [editOpen, setEditOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);

  function load() {
    setLoading(true);
    setError(null);
    Promise.all([
      api.get(`/patients/${id}`),
      api.get(`/appointments?providerId=`), // we'll filter client-side
    ])
      .then(([pRes, aRes]) => {
        setPatient(pRes.data);
        setAppointments(aRes.data.filter(a => a.patient_id === pRes.data.id));
      })
      .catch(err => setError(err.message))
      .finally(() => setLoading(false));
  }

  useEffect(() => { load(); }, [id]);

  async function handleDelete() {
    if (!confirm(`Delete ${patient?.first_name} ${patient?.last_name}? This cannot be undone.`)) return;
    setDeleting(true);
    try {
      await api.delete(`/patients/${id}`);
      showToast('Patient deleted');
      navigate('/patients');
    } catch (err) {
      showToast(err.message || 'Failed to delete', 'error');
      setDeleting(false);
    }
  }

  if (loading) return <Layout><PageLoading /></Layout>;
  if (error) return <Layout><ErrorState message={error} onRetry={load} /></Layout>;
  if (!patient) return <Layout><ErrorState message="Patient not found" /></Layout>;

  const age = calcAge(patient.dob);

  return (
    <Layout>
      <EditModal open={editOpen} onClose={() => setEditOpen(false)} patient={patient} onSaved={setPatient} />

      {/* Back + Actions */}
      <div className="flex items-center justify-between mb-6">
        <Link to="/patients" className="flex items-center gap-1.5 text-sm text-gray-500 hover:text-gray-700 transition-colors">
          <ArrowLeft className="w-4 h-4" />
          Back to Patients
        </Link>
        <div className="flex items-center gap-2">
          <button onClick={() => setEditOpen(true)} className="btn-secondary gap-2">
            <Edit2 className="w-4 h-4" />
            Edit
          </button>
          <button onClick={handleDelete} disabled={deleting} className="btn-danger gap-2">
            <Trash2 className="w-4 h-4" />
            {deleting ? 'Deleting...' : 'Delete'}
          </button>
        </div>
      </div>

      {/* Patient Header */}
      <div className="card card-body mb-6">
        <div className="flex items-start gap-5">
          <div className="w-16 h-16 rounded-2xl bg-primary-100 flex items-center justify-center flex-shrink-0">
            <span className="text-xl font-bold text-primary-700">
              {patient.first_name[0]}{patient.last_name[0]}
            </span>
          </div>
          <div className="flex-1 min-w-0">
            <h1 className="text-2xl font-bold text-gray-900">
              {patient.first_name} {patient.last_name}
            </h1>
            <p className="text-gray-500 text-sm mt-0.5">Patient ID #{patient.id}</p>
            <div className="flex flex-wrap gap-4 mt-4">
              <div className="flex items-center gap-2 text-sm text-gray-600">
                <Calendar className="w-4 h-4 text-gray-400" />
                {formatDate(patient.dob)} <span className="text-gray-400">({age} years old)</span>
              </div>
              {patient.phone && (
                <div className="flex items-center gap-2 text-sm text-gray-600">
                  <Phone className="w-4 h-4 text-gray-400" />
                  {patient.phone}
                </div>
              )}
              {patient.email && (
                <div className="flex items-center gap-2 text-sm text-gray-600">
                  <Mail className="w-4 h-4 text-gray-400" />
                  {patient.email}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Medical History */}
        <div className="lg:col-span-2 card">
          <div className="flex items-center gap-2 px-6 py-4 border-b border-gray-100">
            <Shield className="w-5 h-5 text-primary-600" />
            <h2 className="text-base font-semibold text-gray-900">Medical History</h2>
            <span className="ml-auto text-xs text-gray-400 bg-gray-50 border border-gray-100 px-2 py-0.5 rounded-full">Encrypted</span>
          </div>
          <div className="card-body">
            {patient.medical_history ? (
              <p className="text-sm text-gray-700 leading-relaxed whitespace-pre-line">{patient.medical_history}</p>
            ) : (
              <p className="text-sm text-gray-400 italic">No medical history recorded.</p>
            )}
          </div>
        </div>

        {/* Appointments */}
        <div className="card">
          <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100">
            <div className="flex items-center gap-2">
              <Clock className="w-5 h-5 text-primary-600" />
              <h2 className="text-base font-semibold text-gray-900">Appointments</h2>
            </div>
            <span className="text-xs text-gray-400">{appointments.length} total</span>
          </div>
          <div className="divide-y divide-gray-50">
            {appointments.length === 0 && (
              <div className="px-6 py-6 text-sm text-gray-400 text-center">No appointments found</div>
            )}
            {appointments.map(a => (
              <div key={a.id} className="px-6 py-3">
                <div className="flex items-center justify-between gap-2 mb-1">
                  <span className="text-sm font-medium text-gray-900">
                    {formatDate(a.date)} {formatTime(a.time)}
                  </span>
                  <StatusBadge status={a.status} />
                </div>
                <p className="text-xs text-gray-500">{a.provider_name}</p>
                {a.notes && <p className="text-xs text-gray-400 mt-1 truncate">{a.notes}</p>}
              </div>
            ))}
          </div>
        </div>
      </div>
    </Layout>
  );
}
