import React, { useEffect, useState, useCallback } from 'react';
import api from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import StatusBadge from '../../components/StatusBadge';

const AdminAppointments = () => {
  const { socket } = useAuth();
  const [appointments, setAppointments] = useState([]);
  const [doctors, setDoctors] = useState([]);
  const [doctorFilter, setDoctorFilter] = useState('');
  const [dateFilter, setDateFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    api.get('/admin/doctors').then((res) => setDoctors(res.data.doctors || [])).catch(() => {});
  }, []);

  const fetchAppointments = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (doctorFilter) params.append('doctorId', doctorFilter);
      if (dateFilter) params.append('date', dateFilter);
      if (statusFilter) params.append('status', statusFilter);

      const res = await api.get(`/appointments/all?${params.toString()}`);
      setAppointments(res.data.appointments || []);
    } catch (err) {
      setError('Failed to load appointments.');
    } finally {
      setLoading(false);
    }
  }, [doctorFilter, dateFilter, statusFilter]);

  useEffect(() => {
    fetchAppointments();
  }, [fetchAppointments]);

  useEffect(() => {
    if (!socket) return;
    socket.on('appointmentCreated', fetchAppointments);
    socket.on('appointmentApproved', fetchAppointments);
    socket.on('appointmentRejected', fetchAppointments);
    socket.on('doctorAppointmentUpdated', fetchAppointments);
    socket.on('tokenUpdated', fetchAppointments);
    socket.on('nextPatientUpdated', fetchAppointments);
    socket.on('dashboardUpdated', fetchAppointments);
    return () => {
      socket.off('appointmentCreated', fetchAppointments);
      socket.off('appointmentApproved', fetchAppointments);
      socket.off('appointmentRejected', fetchAppointments);
      socket.off('doctorAppointmentUpdated', fetchAppointments);
      socket.off('tokenUpdated', fetchAppointments);
      socket.off('nextPatientUpdated', fetchAppointments);
      socket.off('dashboardUpdated', fetchAppointments);
    };
  }, [socket, fetchAppointments]);

  const handleAction = async (id, action) => {
    setError('');
    setMessage('');
    try {
      const res = await api.put(`/appointments/${id}/${action}`);
      setMessage(res.data.message);
      fetchAppointments();
    } catch (err) {
      setError(err.response?.data?.message || `Failed to ${action} appointment.`);
    }
  };

  return (
    <div>
      <div className="page-header">
        <h2>Appointment Verification & Tokens</h2>
      </div>

      {message && <div className="alert alert-success">{message}</div>}
      {error && <div className="alert alert-error">{error}</div>}

      <div className="card">
        <div className="filters-bar">
          <select
            className="form-control"
            value={doctorFilter}
            onChange={(e) => setDoctorFilter(e.target.value)}
          >
            <option value="">All Doctors</option>
            {doctors.map((doc) => (
              <option key={doc._id} value={doc._id}>
                Dr. {doc.userId?.name} ({doc.specialization})
              </option>
            ))}
          </select>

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
            <option value="Rejected">Rejected</option>
            <option value="Cancelled">Cancelled</option>
          </select>

          {(doctorFilter || dateFilter || statusFilter) && (
            <button
              className="btn btn-outline btn-sm"
              onClick={() => {
                setDoctorFilter('');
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
          <p style={{ color: 'var(--text-muted)' }}>No appointments match the selected filters.</p>
        ) : (
          <div className="table-wrapper">
            <table>
              <thead>
                <tr>
                  <th>Patient</th>
                  <th>Doctor</th>
                  <th>Date</th>
                  <th>Token</th>
                  <th>Reason</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {appointments.map((appt) => (
                  <tr key={appt._id}>
                    <td>
                      <strong>{appt.patientId?.name}</strong>
                      <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                        {appt.patientId?.phone}
                      </div>
                    </td>
                    <td>
                      Dr. {appt.doctorId?.userId?.name}
                      <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                        {appt.doctorId?.specialization}
                      </div>
                    </td>
                    <td>{appt.appointmentDate}</td>
                    <td>
                      {appt.tokenNumber ? <strong>#{appt.tokenNumber}</strong> : '—'}
                    </td>
                    <td>{appt.reason}</td>
                    <td>
                      <StatusBadge status={appt.status} />
                    </td>
                    <td>
                      <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
                        {appt.status === 'Pending' && (
                          <>
                            <button
                              onClick={() => handleAction(appt._id, 'approve')}
                              className="btn btn-success btn-sm"
                            >
                              Approve
                            </button>
                            <button
                              onClick={() => handleAction(appt._id, 'reject')}
                              className="btn btn-danger btn-sm"
                            >
                              Reject
                            </button>
                          </>
                        )}
                        {['Pending', 'Approved'].includes(appt.status) && (
                          <button
                            onClick={() => handleAction(appt._id, 'cancel')}
                            className="btn btn-outline btn-sm"
                          >
                            Cancel
                          </button>
                        )}
                      </div>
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

export default AdminAppointments;
