import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { HospitalIcon, MailIcon, LockIcon } from '../components/Icons';

const PORTALS = [
  { key: 'Patient', label: 'Patient Portal', subtitle: 'Sign in to book appointments and track tokens' },
  { key: 'Doctor', label: 'Doctor Portal', subtitle: 'Sign in to manage patients and live consultation queue' },
  { key: 'Admin', label: 'Admin Portal', subtitle: 'Sign in to verify appointments, approve doctors & connect portals' },
];

const LoginPage = () => {
  const { login } = useAuth();
  const navigate = useNavigate();

  const [selectedPortal, setSelectedPortal] = useState('Patient');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const activePortal = PORTALS.find((p) => p.key === selectedPortal) || PORTALS[0];

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);

    try {
      const data = await login(email, password);
      const role = data.user.role;

      if (role === 'Admin') navigate('/admin/dashboard');
      else if (role === 'Doctor') navigate('/doctor/dashboard');
      else navigate('/patient/dashboard');
    } catch (err) {
      setError(err.response?.data?.message || 'Login failed. Please check your credentials.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="auth-container">
      <div className="auth-card">
        <div className="auth-header">
          <div className="auth-brand">
            <HospitalIcon size={26} />
          </div>
          <h1>MediQueue Hospital</h1>
          <p>{activePortal.subtitle}</p>
        </div>

        {/* Portal Switcher: Patient | Doctor | Admin */}
        <div className="portal-tabs">
          {PORTALS.map((portal) => (
            <button
              key={portal.key}
              type="button"
              onClick={() => setSelectedPortal(portal.key)}
              className={`portal-tab ${selectedPortal === portal.key ? 'active' : ''}`}
            >
              {portal.key}
            </button>
          ))}
        </div>

        {error && <div className="alert alert-error">{error}</div>}

        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label>Email Address</label>
            <div className="input-with-icon">
              <span className="input-icon">
                <MailIcon />
              </span>
              <input
                type="email"
                className="form-control"
                placeholder="Enter your email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
            </div>
          </div>

          <div className="form-group">
            <label>Password</label>
            <div className="input-with-icon">
              <span className="input-icon">
                <LockIcon />
              </span>
              <input
                type="password"
                className="form-control"
                placeholder="Enter your password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
              />
            </div>
          </div>

          <button
            type="submit"
            className="btn btn-primary"
            style={{ width: '100%', marginTop: '8px' }}
            disabled={submitting}
          >
            {submitting ? 'Signing in...' : `Sign In to ${activePortal.label}`}
          </button>
        </form>

        <div style={{ marginTop: '20px', textAlign: 'center', fontSize: '0.88rem', color: 'var(--text-muted)' }}>
          <p style={{ marginBottom: '6px' }}>
            New Patient?{' '}
            <Link to="/register/patient" style={{ color: 'var(--primary-dark)', fontWeight: 600 }}>
              Register as Patient
            </Link>
          </p>
          <p style={{ marginBottom: '6px' }}>
            Are you a Doctor?{' '}
            <Link to="/register/doctor" style={{ color: 'var(--primary-dark)', fontWeight: 600 }}>
              Register as Doctor
            </Link>
          </p>
          <p>
            Hospital Admin?{' '}
            <Link to="/register/admin" style={{ color: 'var(--primary-dark)', fontWeight: 600 }}>
              Admin Portal Setup
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
};

export default LoginPage;
