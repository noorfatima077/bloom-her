import PasswordInput from '../components/PasswordInput';
import { useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import useAuth from '../hooks/useAuth';
import getErrorMessage from '../utils/getErrorMessage';
import AuthLayout from '../layouts/AuthLayout';
import Alert from '../components/alert';

export default function Login() {
  const { user, login } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ email: '', password: '' });
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  if (user) return <Navigate to="/dashboard" replace />;

  const handleChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      await login(form.email, form.password);
      navigate('/dashboard');
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthLayout title="Welcome back" subtitle="Log in to manage your business.">
      {error && (
        <div className="mb-4">
          <Alert>{error}</Alert>
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="block text-sm text-muted mb-1.5 ml-1">Email</label>
          <input type="email" name="email" value={form.email} onChange={handleChange} required className="neu-input" />
        </div>
        <div>
          <label className="block text-sm text-muted mb-1.5 ml-1">Password</label>
         <PasswordInput
  name="password"
  value={form.password}
  onChange={handleChange}
  required
  autoComplete="current-password"
/>
        </div>
        <button type="submit" disabled={submitting} className="btn-primary w-full">
          {submitting ? 'Logging in...' : 'Log in'}
        </button>
      </form>

      <p className="text-sm text-muted text-center mt-6">
        New here?{' '}
        <Link to="/register" className="font-medium text-gradient">
          Create an account
        </Link>
      </p>
    </AuthLayout>
  );
}