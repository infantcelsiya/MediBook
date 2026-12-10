import React, { useEffect, useState, useCallback } from 'react';
import api from '../../services/api';
import { useAuth } from '../../context/AuthContext';

const AdminPatients = () => {
  const { socket } = useAuth();
  const [patients, setPatients] = useState([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const fetchPatients = useCallback(async () => {
    try {
      const res = await api.get('/admin/patients');
      setPatients(res.data.patients || []);
    } catch (err) {
      setError('Failed to load patients.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchPatients();
  }, [fetchPatients]);

  useEffect(() => {
    if (!socket) return;
    socket.on('patientUpdated', fetchPatients);
    socket.on('dashboardUpdated', fetchPatients);
    return () => {
      socket.off('patientUpdated', fetchPatients);
      socket.off('dashboardUpdated', fetchPatients);
    };
  }, [socket, fetchPatients]);

  const filtered = patients.filter((p) => {
    const q = search.toLowerCase();
    return (
      (p.name || '').toLowerCase().includes(q) ||
      (p.email || '').toLowerCase().includes(q) ||
      (p.phone || '').includes(q)
    );
  });

  if (loading) return <div className="card">Loading patients...</div>;

  return (
    <div>
      <div className="page-header">
        <h2>Patients Directory</h2>
        <input
          type="text"
          className="form-control"
          style={{ maxWidth: '280px' }}
          placeholder="Search name, email, phone..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
      </div>

      {error && <div className="alert alert-error">{error}</div>}

      <div className="card">
        {filtered.length === 0 ? (
          <p style={{ color: 'var(--text-muted)' }}>No patients found.</p>
        ) : (
          <div className="table-wrapper">
            <table>
              <thead>
                <tr>
                  <th>Name</th>
                  <th>Email</th>
                  <th>Phone</th>
                  <th>Age</th>
                  <th>Gender</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((p) => (
                  <tr key={p._id}>
                    <td><strong>{p.name}</strong></td>
                    <td>{p.email}</td>
                    <td>{p.phone}</td>
                    <td>{p.age ?? '—'}</td>
                    <td>{p.gender || '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};

export default AdminPatients;
