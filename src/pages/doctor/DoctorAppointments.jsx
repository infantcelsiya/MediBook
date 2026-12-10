import React, { useEffect, useState, useCallback } from 'react';
import api from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import StatusBadge from '../../components/StatusBadge';

const DoctorAppointments = () => {
  const { socket } = useAuth();
  const [appointments, setAppointments] = useState([]);
  const [dateFilter, setDateFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const fetchAppointments = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (dateFilter) params.append('date', dateFilter);
      if (statusFilter) params.append('status', statusFilter);

      const res = await api.get(`/appointments/doctor?${params.toString()}`);
      setAppointments(res.data.appointments || []);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load appointments.');
    } finally {
      setLoading(false);
    }
  }, [dateFilter, statusFilter]);

  useEffect(() => {
    fetchAppointments();
  }, [fetchAppointments]);

  useEffect(() => {
    if (!socket) return;
    socket.on('doctorAppointmentUpdated', fetchAppointments);
    socket.on('tokenUpdated', fetchAppointments);
    socket.on('nextPatientUpdated', fetchAppointments);
    return () => {
      socket.off('doctorAppointmentUpdated', fetchAppointments);
      socket.off('tokenUpdated', fetchAppointments);
      socket.off('nextPatientUpdated', fetchAppointments);
    };
  }, [socket, fetchAppointments]);

  return (
    <div>
      <div className="page-header">
        <h2>Manage Appointments</h2>
      </div>

      {error && <div className="alert alert-error">{error}</div>}

      <div className="card">
        <div className="filters-bar">
          <input
            type="date"
            className="form-control"
            value={dateFilter}
            onChange={(e) => setDateFilter(e.target.value)}
          />
          <select
            className="form-control"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
          >
            <option value="">All Statuses</option>
            <option value="Pending">Pending</option>
            <option value="Approved">Approved</option>
            <option value="Completed">Completed</option>
            <option value="Cancelled">Cancelled</option>
            <option value="Rejected">Rejected</option>
          </select>
          {(dateFilter || statusFilter) && (
            <button
              className="btn btn-outline btn-sm"
              onClick={() => {
                setDateFilter('');
                setStatusFilter('');
              }}
            >
              Clear Filters
            </button>
          )}
        </div>

        {loading ? (
          <p>Loading appointments...</p>
        ) : appointments.length === 0 ? (
          <p style={{ color: 'var(--text-muted)' }}>No appointments found.</p>
        ) : (
          <div className="table-wrapper">
            <table>
              <thead>
                <tr>
                  <th>Patient Name</th>
                  <th>Phone</th>
                  <th>Date</th>
                  <th>Token</th>
                  <th>Reason</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {appointments.map((appt) => (
                  <tr key={appt._id}>
                    <td>{appt.patientId?.name || 'N/A'}</td>
                    <td>{appt.patientId?.phone || 'N/A'}</td>
                    <td>{appt.appointmentDate}</td>
                    <td>{appt.tokenNumber ? <strong>#{appt.tokenNumber}</strong> : '—'}</td>
                    <td>{appt.reason}</td>
                    <td>
                      <StatusBadge status={appt.status} />
                    </td>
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

export default DoctorAppointments;
