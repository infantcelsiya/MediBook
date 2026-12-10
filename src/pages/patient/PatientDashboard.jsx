import React, { useEffect, useState, useCallback } from 'react';
import { Link } from 'react-router-dom';
import api from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { getLocalTodayDate } from '../../utils/date';
import StatusBadge from '../../components/StatusBadge';

const PatientDashboard = () => {
  const { user, socket } = useAuth();
  const [appointments, setAppointments] = useState([]);
  const [tokenPositions, setTokenPositions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  const today = getLocalTodayDate();

  const fetchData = useCallback(async () => {
    try {
      const [apptRes, posRes] = await Promise.all([
        api.get('/appointments/my'),
        api.get('/tokens/my-position'),
      ]);
      setAppointments(apptRes.data.appointments || []);
      setTokenPositions(posRes.data.positions || []);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load dashboard data.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  // Subscribe to Socket.IO real-time updates for patient's queue rooms
  useEffect(() => {
    if (!socket) return;

    // Join each approved appointment's doctor-date queue room
    tokenPositions.forEach((pos) => {
      socket.emit('joinDoctorQueue', {
        doctorId: pos.doctorId,
        date: pos.appointmentDate,
      });
    });

    const handleRealtimeUpdate = (payload) => {
      if (payload?.message) {
        setMessage(payload.message);
      }
      fetchData();
    };

    socket.on('appointmentApproved', handleRealtimeUpdate);
    socket.on('appointmentRejected', handleRealtimeUpdate);
    socket.on('appointmentCompleted', handleRealtimeUpdate);
    socket.on('tokenUpdated', handleRealtimeUpdate);
    socket.on('nextPatientUpdated', handleRealtimeUpdate);
    socket.on('doctorAvailabilityUpdated', handleRealtimeUpdate);

    return () => {
      socket.off('appointmentApproved', handleRealtimeUpdate);
      socket.off('appointmentRejected', handleRealtimeUpdate);
      socket.off('appointmentCompleted', handleRealtimeUpdate);
      socket.off('tokenUpdated', handleRealtimeUpdate);
      socket.off('nextPatientUpdated', handleRealtimeUpdate);
      socket.off('doctorAvailabilityUpdated', handleRealtimeUpdate);
    };
  }, [socket, tokenPositions.length, fetchData]);

  const handleCancel = async (id) => {
    setError('');
    setMessage('');
    try {
      await api.put(`/appointments/${id}/cancel`);
      setMessage('Appointment cancelled successfully.');
      fetchData();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to cancel appointment.');
    }
  };

  // Compute dashboard statistics
  const totalCount = appointments.length;
  const upcomingCount = appointments.filter(
    (a) => ['Pending', 'Approved'].includes(a.status) && a.appointmentDate >= today
  ).length;
  const completedCount = appointments.filter((a) => a.status === 'Completed').length;
  const cancelledCount = appointments.filter((a) => a.status === 'Cancelled').length;

  if (loading) return <div className="card">Loading your dashboard...</div>;

  return (
    <div>
      <div className="page-header">
        <div>
          <h2>Welcome back, {user?.name}!</h2>
          <p style={{ color: 'var(--text-muted)', fontSize: '0.92rem' }}>
            Track your appointments and live consultation tokens in real time.
          </p>
        </div>
        <Link to="/patient/book" className="btn btn-primary">
          + Book Appointment
        </Link>
      </div>

      {message && <div className="alert alert-success">{message}</div>}
      {error && <div className="alert alert-error">{error}</div>}

      {/* Statistics Cards */}
      <div className="stats-grid">
        <div className="stat-card">
          <div className="stat-label">Total Appointments</div>
          <div className="stat-value">{totalCount}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Upcoming</div>
          <div className="stat-value">{upcomingCount}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Completed</div>
          <div className="stat-value">{completedCount}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Cancelled</div>
          <div className="stat-value">{cancelledCount}</div>
        </div>
      </div>

      {/* Live Token Tracking */}
      <div className="card">
        <h3 className="card-title">Live Token Tracking</h3>
        {tokenPositions.length === 0 ? (
          <p style={{ color: 'var(--text-muted)' }}>
            No active approved tokens at the moment. Once an admin approves your appointment, your live token will appear here.
          </p>
        ) : (
          <div className="token-highlight-grid">
            {tokenPositions.map((pos) => (
              <div key={pos.appointmentId} className="token-card">
                <div style={{ fontSize: '0.85rem', opacity: 0.9 }}>
                  Dr. {pos.doctorName} ({pos.specialization}) • {pos.appointmentDate}
                </div>
                <div className="token-number">Token #{pos.myTokenNumber}</div>
                <div style={{ fontSize: '0.95rem', marginBottom: '6px' }}>
                  <strong>Currently Attending:</strong>{' '}
                  {pos.currentlyAttendingToken ? `#${pos.currentlyAttendingToken}` : 'Not Started Yet'}
                </div>
                <div style={{ fontSize: '0.9rem', opacity: 0.95 }}>
                  <strong>Total Approved in Queue:</strong> {pos.totalApprovedAppointments}
                </div>
                <div style={{ fontSize: '0.9rem', marginTop: '6px', fontWeight: 600 }}>
                  {pos.estimatedWaitStatus}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Appointments Table */}
      <div className="card">
        <h3 className="card-title">My Appointments</h3>
        {appointments.length === 0 ? (
          <p style={{ color: 'var(--text-muted)' }}>You have not booked any appointments yet.</p>
        ) : (
          <div className="table-wrapper">
            <table>
              <thead>
                <tr>
                  <th>Doctor</th>
                  <th>Specialization</th>
                  <th>Date</th>
                  <th>Token</th>
                  <th>Reason</th>
                  <th>Status</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                {appointments.map((appt) => (
                  <tr key={appt._id}>
                    <td>Dr. {appt.doctorId?.userId?.name || 'N/A'}</td>
                    <td>{appt.doctorId?.specialization || 'N/A'}</td>
                    <td>{appt.appointmentDate}</td>
                    <td>
                      {appt.tokenNumber ? (
                        <strong>#{appt.tokenNumber}</strong>
                      ) : (
                        <span style={{ color: 'var(--text-muted)' }}>—</span>
                      )}
                    </td>
                    <td>{appt.reason}</td>
                    <td>
                      <StatusBadge status={appt.status} />
                    </td>
                    <td>
                      {['Pending', 'Approved'].includes(appt.status) && (
                        <button
                          onClick={() => handleCancel(appt._id)}
                          className="btn btn-danger btn-sm"
                        >
                          Cancel
                        </button>
                      )}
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

export default PatientDashboard;
