import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import StatusBadge from '../../components/StatusBadge';

const FindDoctors = () => {
  const { socket } = useAuth();
  const [doctors, setDoctors] = useState([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const fetchDoctors = async () => {
    try {
      const res = await api.get('/doctors');
      setDoctors(res.data.doctors || []);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to fetch doctors.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDoctors();
  }, []);

  useEffect(() => {
    if (!socket) return;
    socket.on('doctorAvailabilityUpdated', fetchDoctors);
    socket.on('doctorUpdated', fetchDoctors);
    return () => {
      socket.off('doctorAvailabilityUpdated', fetchDoctors);
      socket.off('doctorUpdated', fetchDoctors);
    };
  }, [socket]);

  const filteredDoctors = doctors.filter((doc) => {
    const name = doc.userId?.name?.toLowerCase() || '';
    const spec = doc.specialization?.toLowerCase() || '';
    const q = search.toLowerCase();
    return name.includes(q) || spec.includes(q);
  });

  if (loading) return <div className="card">Loading available doctors...</div>;

  return (
    <div>
      <div className="page-header">
        <h2>Find Doctors</h2>
        <input
          type="text"
          className="form-control"
          style={{ maxWidth: '300px' }}
          placeholder="Search by name or specialization..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
      </div>

      {error && <div className="alert alert-error">{error}</div>}

      {filteredDoctors.length === 0 ? (
        <div className="card">
          <p style={{ color: 'var(--text-muted)' }}>No approved doctors match your search.</p>
        </div>
      ) : (
        <div className="doctors-grid">
          {filteredDoctors.map((doc) => {
            const avail = doc.availabilityForDate;
            const initials = (doc.userId?.name || 'DR')
              .split(' ')
              .map((w) => w[0])
              .join('')
              .slice(0, 2)
              .toUpperCase();

            return (
              <div key={doc._id} className="doctor-card">
                <div className="doctor-card-header">
                  {doc.profileImage ? (
                    <img
                      src={doc.profileImage}
                      alt={doc.userId?.name}
                      className="doctor-avatar"
                    />
                  ) : (
                    <div className="doctor-avatar">{initials}</div>
                  )}
                  <div>
                    <h3 style={{ fontSize: '1.05rem' }}>Dr. {doc.userId?.name}</h3>
                    <div style={{ color: 'var(--primary)', fontWeight: 600, fontSize: '0.88rem' }}>
                      {doc.specialization}
                    </div>
                  </div>
                </div>

                <div style={{ fontSize: '0.88rem', color: 'var(--text-muted)' }}>
                  <div><strong>Qualification:</strong> {doc.qualification}</div>
                  <div><strong>Experience:</strong> {doc.experience} years</div>
                  <div><strong>Consultation Fee:</strong> ${doc.consultationFee}</div>
                  <div><strong>Available Days:</strong> {doc.availableDays?.join(', ')}</div>
                  <div>
                    <strong>Hours:</strong> {doc.workingHours?.start} - {doc.workingHours?.end}
                  </div>
                </div>

                <div style={{ marginTop: '4px' }}>
                  <StatusBadge status={avail?.statusText || 'Available'} />
                  {avail?.reason && !avail?.available && (
                    <div style={{ fontSize: '0.8rem', color: 'var(--danger)', marginTop: '4px' }}>
                      {avail.reason}
                    </div>
                  )}
                </div>

                <Link
                  to={`/patient/book?doctorId=${doc._id}`}
                  className="btn btn-primary btn-sm"
                  style={{ marginTop: 'auto' }}
                >
                  Book Appointment
                </Link>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

export default FindDoctors;
