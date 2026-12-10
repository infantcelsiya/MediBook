import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { HospitalIcon } from '../components/Icons';

const ALL_DAYS = [
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday',
  'Saturday',
  'Sunday',
];

const DoctorRegisterPage = () => {
  const { registerDoctor } = useAuth();
  const navigate = useNavigate();

  const [formData, setFormData] = useState({
    name: '',
    email: '',
    phone: '',
    password: '',
    specialization: '',
    qualification: '',
    experience: '',
    consultationFee: '',
    profileImage: '',
    startTime: '09:00',
    endTime: '17:00',
    maxAppointments: 20,
    availableDays: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'],
  });

  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const toggleDay = (day) => {
    setFormData((prev) => {
      const exists = prev.availableDays.includes(day);
      return {
        ...prev,
        availableDays: exists
          ? prev.availableDays.filter((d) => d !== day)
          : [...prev.availableDays, day],
      };
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);

    try {
      await registerDoctor({
        name: formData.name,
        email: formData.email,
        phone: formData.phone,
        password: formData.password,
        specialization: formData.specialization,
        qualification: formData.qualification,
        experience: Number(formData.experience),
        consultationFee: Number(formData.consultationFee),
        profileImage: formData.profileImage,
        availableDays: formData.availableDays,
        workingHours: {
          start: formData.startTime,
          end: formData.endTime,
        },
        maxAppointments: Number(formData.maxAppointments),
      });
      navigate('/doctor/dashboard');
    } catch (err) {
      setError(err.response?.data?.message || 'Doctor registration failed.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="auth-container">
      <div className="auth-card wide">
        <div className="auth-header">
          <div className="auth-brand">
            <HospitalIcon size={26} />
          </div>
          <h1>Doctor Registration</h1>
          <p>Register your profile (Admin approval is required before appearing to patients)</p>
        </div>

        {error && <div className="alert alert-error">{error}</div>}

        <form onSubmit={handleSubmit}>
          <div className="form-row">
            <div className="form-group">
              <label>Doctor Name</label>
              <input type="text" name="name" className="form-control" value={formData.name} onChange={handleChange} required />
            </div>
            <div className="form-group">
              <label>Email</label>
              <input type="email" name="email" className="form-control" value={formData.email} onChange={handleChange} required />
            </div>
          </div>

          <div className="form-row">
            <div className="form-group">
              <label>Phone Number</label>
              <input type="text" name="phone" className="form-control" value={formData.phone} onChange={handleChange} required />
            </div>
            <div className="form-group">
              <label>Password (min 6 chars)</label>
              <input type="password" name="password" minLength={6} className="form-control" value={formData.password} onChange={handleChange} required />
            </div>
          </div>

          <div className="form-row">
            <div className="form-group">
              <label>Specialization</label>
              <input type="text" name="specialization" placeholder="e.g., Cardiologist" className="form-control" value={formData.specialization} onChange={handleChange} required />
            </div>
            <div className="form-group">
              <label>Qualification</label>
              <input type="text" name="qualification" placeholder="e.g., MBBS, MD" className="form-control" value={formData.qualification} onChange={handleChange} required />
            </div>
          </div>

          <div className="form-row">
            <div className="form-group">
              <label>Experience (Years)</label>
              <input type="number" name="experience" min="0" className="form-control" value={formData.experience} onChange={handleChange} required />
            </div>
            <div className="form-group">
              <label>Consultation Fee ($)</label>
              <input type="number" name="consultationFee" min="0" className="form-control" value={formData.consultationFee} onChange={handleChange} required />
            </div>
            <div className="form-group">
              <label>Max Daily Appointments</label>
              <input type="number" name="maxAppointments" min="1" className="form-control" value={formData.maxAppointments} onChange={handleChange} required />
            </div>
          </div>

          <div className="form-row">
            <div className="form-group">
              <label>Working Hours Start</label>
              <input type="time" name="startTime" className="form-control" value={formData.startTime} onChange={handleChange} required />
            </div>
            <div className="form-group">
              <label>Working Hours End</label>
              <input type="time" name="endTime" className="form-control" value={formData.endTime} onChange={handleChange} required />
            </div>
            <div className="form-group">
              <label>Profile Image URL (Optional)</label>
              <input type="text" name="profileImage" placeholder="https://..." className="form-control" value={formData.profileImage} onChange={handleChange} />
            </div>
          </div>

          <div className="form-group">
            <label>Available Working Days</label>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', marginTop: '6px' }}>
              {ALL_DAYS.map((day) => {
                const selected = formData.availableDays.includes(day);
                return (
                  <button
                    type="button"
                    key={day}
                    onClick={() => toggleDay(day)}
                    className={`btn btn-sm ${selected ? 'btn-primary' : 'btn-outline'}`}
                  >
                    {day.slice(0, 3)}
                  </button>
                );
              })}
            </div>
          </div>

          <button
            type="submit"
            className="btn btn-primary"
            style={{ width: '100%', marginTop: '8px' }}
            disabled={submitting}
          >
            {submitting ? 'Submitting Registration...' : 'Register as Doctor'}
          </button>
        </form>

        <p style={{ marginTop: '16px', textAlign: 'center', fontSize: '0.9rem', color: 'var(--text-muted)' }}>
          Already registered?{' '}
          <Link to="/login" style={{ color: 'var(--primary)', fontWeight: 600 }}>
            Sign In
          </Link>
        </p>
      </div>
    </div>
  );
};

export default DoctorRegisterPage;
