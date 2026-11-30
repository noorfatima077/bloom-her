import PasswordInput from '../components/PasswordInput';
import { useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import useAuth from '../hooks/useAuth';
import getErrorMessage from '../utils/getErrorMessage';
import { BUSINESS_TYPES } from '../utils/constants';
import AuthLayout from '../layouts/AuthLayout';
import Alert from '../components/alert';

export default function Register() {
  const { user, register } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({
    name: '',
    email: '',
    password: '',
    businessName: '',
    businessType: BUSINESS_TYPES[0],
  });
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  if (user) return <Navigate to="/dashboard" replace />;

  const handleChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      await register(form);
      navigate('/dashboard');
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  const label = 'block text-sm text-muted mb-1.5 ml-1';

  return (
    <AuthLayout title="Create your account" subtitle="Set up your business in a minute.">
      {error && (
        <div className="mb-4">
          <Alert>{error}</Alert>
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className={label}>Your name</label>
          <input name="name" value={form.name} onChange={handleChange} required className="neu-input" />
        </div>
        <div>
          <label className={label}>Email</label>
          <input type="email" name="email" value={form.email} onChange={handleChange} required className="neu-input" />
        </div>
        <div>
          <label className={label}>Password (min 6 characters)</label>
          <PasswordInput
  name="password"
  value={form.password}
  onChange={handleChange}
  required minLength = {6}
  autoComplete="new-password"
/>
        </div>
        <div>
          <label className={label}>Business name</label>
          <input name="businessName" value={form.businessName} onChange={handleChange} required className="neu-input" />
        </div>
        <div>
          <label className={label}>Business type</label>
          <select name="businessType" value={form.businessType} onChange={handleChange} className="neu-input">
            {BUSINESS_TYPES.map((type) => (
              <option key={type} value={type}>{type}</option>
            ))}
          </select>
        </div>
        <button type="submit" disabled={submitting} className="btn-primary w-full">
          {submitting ? 'Creating account...' : 'Create account'}
        </button>
      </form>

      <p className="text-sm text-muted text-center mt-6">
        Already have an account?{' '}
        <Link to="/login" className="font-medium text-gradient">
          Log in
        </Link>
      </p>
    </AuthLayout>
  );
}