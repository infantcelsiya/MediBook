import React, { useEffect, useState, useCallback } from 'react';
import api from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import StatusBadge from '../../components/StatusBadge';

const AdminDashboard = () => {
  const { socket } = useAuth();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  const fetchDashboard = useCallback(async () => {
    try {
      const res = await api.get('/admin/dashboard');
      setData(res.data);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load admin dashboard.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchDashboard();
  }, [fetchDashboard]);

  // Listen to real-time Socket.IO events on hospital-dashboard room
  useEffect(() => {
    if (!socket) return;

    socket.on('dashboardUpdated', fetchDashboard);
    socket.on('doctorAvailabilityUpdated', fetchDashboard);
    socket.on('doctorUpdated', fetchDashboard);
    socket.on('appointmentCreated', fetchDashboard);
    socket.on('appointmentApproved', fetchDashboard);
    socket.on('appointmentRejected', fetchDashboard);
    socket.on('tokenUpdated', fetchDashboard);
    socket.on('nextPatientUpdated', fetchDashboard);

    return () => {
      socket.off('dashboardUpdated', fetchDashboard);
      socket.off('doctorAvailabilityUpdated', fetchDashboard);
      socket.off('doctorUpdated', fetchDashboard);
      socket.off('appointmentCreated', fetchDashboard);
      socket.off('appointmentApproved', fetchDashboard);
      socket.off('appointmentRejected', fetchDashboard);
      socket.off('tokenUpdated', fetchDashboard);
      socket.off('nextPatientUpdated', fetchDashboard);
    };
  }, [socket, fetchDashboard]);

  const handleAppointmentAction = async (id, action) => {
    setError('');
    setMessage('');
    try {
      const res = await api.put(`/appointments/${id}/${action}`);
      setMessage(res.data.message);
      fetchDashboard();
    } catch (err) {
      setError(err.response?.data?.message || `Failed to ${action} appointment.`);
    }
  };

  const handleDoctorAction = async (id, action) => {
    setError('');
    setMessage('');
    try {
      const res = await api.put(`/admin/doctors/${id}/${action}`);
      setMessage(res.data.message);
      fetchDashboard();
    } catch (err) {
      setError(err.response?.data?.message || `Failed to ${action} doctor.`);
    }
  };

  if (loading) return <div className="card">Loading live hospital dashboard...</div>;
  if (!data) return <div className="alert alert-error">{error || 'Unable to load dashboard.'}</div>;

  const {
    stats,
    liveToday,
    doctorStats,
    pendingDoctors = [],
    pendingAppointmentsList = [],
    recentActivity = [],
    today,
  } = data;

  return (
    <div>
      <div className="page-header">
        <div>
          <h2>Live Hospital Dashboard</h2>
          <p style={{ color: 'var(--text-muted)', fontSize: '0.92rem' }}>
            Real-time overview of all doctor and patient activities for {today}
          </p>
        </div>
        <button onClick={fetchDashboard} className="btn btn-outline btn-sm">
          Refresh
        </button>
      </div>

      {message && <div className="alert alert-success">{message}</div>}
      {error && <div className="alert alert-error">{error}</div>}

      {/* Overall Hospital Statistics */}
      <div className="stats-grid">
        <div className="stat-card">
          <div className="stat-label">Total Doctors</div>
          <div className="stat-value">{stats.totalDoctors}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Total Patients</div>
          <div className="stat-value">{stats.totalPatients}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Total Appointments</div>
          <div className="stat-value">{stats.totalAppointments}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Today&apos;s Appointments</div>
          <div className="stat-value">{stats.todaysAppointments}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Pending Requests</div>
          <div className="stat-value">{stats.pendingAppointments}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Approved</div>
          <div className="stat-value">{stats.approvedAppointments}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Rejected</div>
          <div className="stat-value">{stats.rejectedAppointments || 0}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Completed</div>
          <div className="stat-value">{stats.completedAppointments}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Cancelled</div>
          <div className="stat-value">{stats.cancelledAppointments}</div>
        </div>
      </div>

      {/* Pending Appointment Confirmations */}
      <div className="card">
        <h3 className="card-title">
          Pending Appointment Confirmations ({pendingAppointmentsList.length})
        </h3>
        {pendingAppointmentsList.length === 0 ? (
          <p style={{ color: 'var(--text-muted)' }}>No pending appointment requests.</p>
        ) : (
          <div className="table-wrapper">
            <table>
              <thead>
                <tr>
                  <th>Patient</th>
                  <th>Doctor</th>
                  <th>Date</th>
                  <th>Reason</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                {pendingAppointmentsList.map((appt) => (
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
                    <td>{appt.reason}</td>
                    <td>
                      <div style={{ display: 'flex', gap: '6px' }}>
                        <button
                          onClick={() => handleAppointmentAction(appt._id, 'approve')}
                          className="btn btn-success btn-sm"
                        >
                          Confirm &amp; Generate Token
                        </button>
                        <button
                          onClick={() => handleAppointmentAction(appt._id, 'reject')}
                          className="btn btn-danger btn-sm"
                        >
                          Reject
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Pending Doctor Approvals */}
      {pendingDoctors.length > 0 && (
        <div className="card">
          <h3 className="card-title">
            Pending Doctor Registrations ({pendingDoctors.length})
          </h3>
          <div className="table-wrapper">
            <table>
              <thead>
                <tr>
                  <th>Doctor Name</th>
                  <th>Specialization</th>
                  <th>Qualification</th>
                  <th>Fee</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                {pendingDoctors.map((doc) => (
                  <tr key={doc._id}>
                    <td>
                      <strong>Dr. {doc.userId?.name}</strong>
                      <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                        {doc.userId?.email}
                      </div>
                    </td>
                    <td>{doc.specialization}</td>
                    <td>{doc.qualification}</td>
                    <td>${doc.consultationFee}</td>
                    <td>
                      <div style={{ display: 'flex', gap: '6px' }}>
                        <button
                          onClick={() => handleDoctorAction(doc._id, 'approve')}
                          className="btn btn-success btn-sm"
                        >
                          Approve
                        </button>
                        <button
                          onClick={() => handleDoctorAction(doc._id, 'reject')}
                          className="btn btn-danger btn-sm"
                        >
                          Reject
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Live Today Metrics */}
      <div className="card">
        <h3 className="card-title">Today&apos;s Live Queue Metrics</h3>
        <div className="stats-grid" style={{ marginBottom: 0 }}>
          <div className="stat-card">
            <div className="stat-label">Patients Attended Today</div>
            <div className="stat-value">{liveToday.todayAttended}</div>
          </div>
          <div className="stat-card">
            <div className="stat-label">Patients Waiting</div>
            <div className="stat-value">{liveToday.todayWaiting}</div>
          </div>
          <div className="stat-card">
            <div className="stat-label">Approved Today</div>
            <div className="stat-value">{liveToday.todayApproved}</div>
          </div>
          <div className="stat-card">
            <div className="stat-label">Completed Today</div>
            <div className="stat-value">{liveToday.todayCompleted}</div>
          </div>
        </div>
      </div>

      {/* Doctor-Wise Live Statistics */}
      <div className="card">
        <h3 className="card-title">Doctor-Wise Live Token &amp; Queue Status</h3>
        {doctorStats.length === 0 ? (
          <p style={{ color: 'var(--text-muted)' }}>No active approved doctors found.</p>
        ) : (
          <div className="table-wrapper">
            <table>
              <thead>
                <tr>
                  <th>Doctor</th>
                  <th>Specialization</th>
                  <th>Availability</th>
                  <th>Current Token</th>
                  <th>Next Token</th>
                  <th>Waiting</th>
                  <th>Completed</th>
                  <th>Pending</th>
                </tr>
              </thead>
              <tbody>
                {doctorStats.map((doc) => (
                  <tr key={doc.doctorId}>
                    <td><strong>Dr. {doc.name}</strong></td>
                    <td>{doc.specialization}</td>
                    <td>
                      <StatusBadge status={doc.todayAvailability?.statusText || 'Available'} />
                    </td>
                    <td>
                      {doc.currentToken ? (
                        <strong style={{ color: 'var(--primary)' }}>#{doc.currentToken}</strong>
                      ) : (
                        '—'
                      )}
                    </td>
                    <td>{doc.nextToken ? `#${doc.nextToken}` : '—'}</td>
                    <td>{doc.waitingCount}</td>
                    <td>{doc.completedCount}</td>
                    <td>{doc.pendingCount}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Recent Patient & Doctor Activity */}
      <div className="card">
        <h3 className="card-title">Recent Patient &amp; Doctor Activity</h3>
        {recentActivity.length === 0 ? (
          <p style={{ color: 'var(--text-muted)' }}>No appointment activity recorded yet.</p>
        ) : (
          <div className="table-wrapper">
            <table>
              <thead>
                <tr>
                  <th>Patient</th>
                  <th>Doctor</th>
                  <th>Date</th>
                  <th>Token</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {recentActivity.map((act) => (
                  <tr key={act._id}>
                    <td>{act.patientId?.name || 'N/A'}</td>
                    <td>Dr. {act.doctorId?.userId?.name || 'N/A'}</td>
                    <td>{act.appointmentDate}</td>
                    <td>{act.tokenNumber ? <strong>#{act.tokenNumber}</strong> : '—'}</td>
                    <td>
                      <StatusBadge status={act.status} />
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

export default AdminDashboard;
