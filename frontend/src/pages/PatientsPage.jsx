import { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../lib/api';
import Layout from '../components/Layout';
import { Modal } from '../components/ui/Modal';
import { Input, Textarea } from '../components/ui/Input';
import { PageLoading, LoadingSpinner } from '../components/ui/Loading';
import { EmptyState, ErrorState } from '../components/ui/EmptyState';
import { showToast } from '../components/ui/Toast';
import { Users, Search, Plus, ArrowRight, User } from 'lucide-react';

function calcAge(dob) {
  if (!dob) return '';
  const diff = Date.now() - new Date(dob + 'T00:00:00').getTime();
  return Math.floor(diff / (365.25 * 24 * 60 * 60 * 1000));
}

function AddPatientModal({ open, onClose, onSaved }) {
  const empty = { firstName: '', lastName: '', dob: '', phone: '', email: '', medicalHistory: '' };
  const [form, setForm] = useState(empty);
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);

  function reset() { setForm(empty); setErrors({}); }

  function validate() {
    const e = {};
    if (!form.firstName.trim()) e.firstName = 'Required';
    if (!form.lastName.trim()) e.lastName = 'Required';
    if (!form.dob) e.dob = 'Required';
    if (form.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email)) e.email = 'Invalid email';
    return e;
  }

  async function handleSubmit(e) {
    e.preventDefault();
    const errs = validate();
    if (Object.keys(errs).length) { setErrors(errs); return; }
    setSaving(true);
    try {
      const res = await api.post('/patients', form);
      showToast(`${res.data.first_name} ${res.data.last_name} added successfully`);
      onSaved(res.data);
      reset();
      onClose();
    } catch (err) {
      showToast(err.message || 'Failed to add patient', 'error');
    } finally {
      setSaving(false);
    }
  }

  function handleClose() { reset(); onClose(); }

  return (
    <Modal open={open} onClose={handleClose} title="Add New Patient" size="lg">
      <form onSubmit={handleSubmit} className="space-y-4" noValidate>
        <div className="grid grid-cols-2 gap-4">
          <Input
            label="First Name" required value={form.firstName} error={errors.firstName}
            onChange={e => setForm(f => ({ ...f, firstName: e.target.value }))}
            placeholder="James"
          />
          <Input
            label="Last Name" required value={form.lastName} error={errors.lastName}
            onChange={e => setForm(f => ({ ...f, lastName: e.target.value }))}
            placeholder="Morrison"
          />
        </div>
        <Input
          label="Date of Birth" type="date" required value={form.dob} error={errors.dob}
          onChange={e => setForm(f => ({ ...f, dob: e.target.value }))}
          max={new Date().toISOString().slice(0, 10)}
        />
        <div className="grid grid-cols-2 gap-4">
          <Input
            label="Phone" type="tel" value={form.phone}
            onChange={e => setForm(f => ({ ...f, phone: e.target.value }))}
            placeholder="(555) 000-0000"
          />
          <Input
            label="Email" type="email" value={form.email} error={errors.email}
            onChange={e => setForm(f => ({ ...f, email: e.target.value }))}
            placeholder="patient@email.com"
          />
        </div>
        <Textarea
          label="Medical History"
          value={form.medicalHistory}
          onChange={e => setForm(f => ({ ...f, medicalHistory: e.target.value }))}
          placeholder="Existing conditions, medications, allergies..."
          hint="Stored encrypted at rest"
          rows={4}
        />
        <div className="flex justify-end gap-3 pt-2">
          <button type="button" onClick={handleClose} className="btn-secondary">Cancel</button>
          <button type="submit" disabled={saving} className="btn-primary">
            {saving ? <><LoadingSpinner size="sm" className="mr-2" />Saving...</> : 'Add Patient'}
          </button>
        </div>
      </form>
    </Modal>
  );
}

export default function PatientsPage() {
  const [patients, setPatients] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [search, setSearch] = useState('');
  const [searchInput, setSearchInput] = useState('');
  const [addOpen, setAddOpen] = useState(false);

  const load = useCallback((q = '') => {
    setLoading(true);
    setError(null);
    api.get(`/patients${q ? `?search=${encodeURIComponent(q)}` : ''}`)
      .then(res => setPatients(res.data))
      .catch(err => setError(err.message))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => { load(); }, [load]);

  useEffect(() => {
    const t = setTimeout(() => {
      if (searchInput !== search) {
        setSearch(searchInput);
        load(searchInput);
      }
    }, 350);
    return () => clearTimeout(t);
  }, [searchInput]);

  function handleSaved(patient) {
    setPatients(prev => [patient, ...prev]);
  }

  return (
    <Layout>
      <AddPatientModal open={addOpen} onClose={() => setAddOpen(false)} onSaved={handleSaved} />

      <div className="mb-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Patients</h1>
          <p className="text-gray-500 text-sm mt-0.5">
            {loading ? 'Loading...' : `${patients.length} patient${patients.length !== 1 ? 's' : ''} found`}
          </p>
        </div>
        <button onClick={() => setAddOpen(true)} className="btn-primary gap-2 self-start sm:self-auto">
          <Plus className="w-4 h-4" />
          Add Patient
        </button>
      </div>

      {/* Search */}
      <div className="card card-body mb-6">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
          <input
            type="text"
            value={searchInput}
            onChange={e => setSearchInput(e.target.value)}
            placeholder="Search by name, email, or phone..."
            className="input-field pl-9"
          />
        </div>
      </div>

      {loading && <PageLoading />}
      {!loading && error && <ErrorState message={error} onRetry={() => load(search)} />}

      {!loading && !error && patients.length === 0 && (
        <EmptyState
          icon={Users}
          title={search ? 'No patients found' : 'No patients yet'}
          message={search ? `No results for "${search}". Try a different search.` : 'Add your first patient to get started.'}
          action={!search && (
            <button onClick={() => setAddOpen(true)} className="btn-primary">
              <Plus className="w-4 h-4 mr-1.5" />Add Patient
            </button>
          )}
        />
      )}

      {!loading && !error && patients.length > 0 && (
        <div className="card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-gray-50 border-b border-gray-200">
                  <th className="text-left px-6 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wide">Patient</th>
                  <th className="text-left px-6 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wide hidden sm:table-cell">Date of Birth</th>
                  <th className="text-left px-6 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wide hidden md:table-cell">Contact</th>
                  <th className="text-left px-6 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wide hidden lg:table-cell">Registered</th>
                  <th className="px-6 py-3" />
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {patients.map(p => (
                  <tr key={p.id} className="hover:bg-gray-50 transition-colors">
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-3">
                        <div className="w-9 h-9 rounded-full bg-primary-100 flex items-center justify-center flex-shrink-0">
                          <span className="text-sm font-semibold text-primary-700">
                            {p.first_name[0]}{p.last_name[0]}
                          </span>
                        </div>
                        <div>
                          <p className="font-medium text-gray-900">{p.first_name} {p.last_name}</p>
                          <p className="text-xs text-gray-400">ID #{p.id}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4 text-gray-600 hidden sm:table-cell">
                      {p.dob && new Date(p.dob + 'T00:00:00').toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}
                      <span className="text-gray-400 text-xs ml-1">({calcAge(p.dob)} yrs)</span>
                    </td>
                    <td className="px-6 py-4 hidden md:table-cell">
                      <p className="text-gray-600">{p.phone || '—'}</p>
                      <p className="text-xs text-gray-400">{p.email || ''}</p>
                    </td>
                    <td className="px-6 py-4 text-gray-500 text-xs hidden lg:table-cell">
                      {p.created_at && new Date(p.created_at).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}
                    </td>
                    <td className="px-6 py-4 text-right">
                      <Link
                        to={`/patients/${p.id}`}
                        className="inline-flex items-center gap-1.5 text-sm font-medium text-primary-600 hover:text-primary-700 transition-colors"
                      >
                        View <ArrowRight className="w-3.5 h-3.5" />
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </Layout>
  );
}
