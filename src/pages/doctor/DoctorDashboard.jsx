import React, { useEffect, useState, useCallback } from 'react';
import api from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { getLocalTodayDate } from '../../utils/date';
import StatusBadge from '../../components/StatusBadge';

const DoctorDashboard = () => {
  const { user, doctorProfile, socket, refreshUser } = useAuth();
  const [allAppointments, setAllAppointments] = useState([]);
  const [queueData, setQueueData] = useState(null);
  const [availability, setAvailability] = useState(null);
  const [loading, setLoading] = useState(true);
  const [advancing, setAdvancing] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  const today = getLocalTodayDate();

  const fetchDashboard = useCallback(async () => {
    try {
      const [apptRes, availRes] = await Promise.all([
        api.get('/appointments/doctor'),
        api.get('/doctors/my-availability'),
      ]);
      setAllAppointments(apptRes.data.appointments || []);
      setAvailability(availRes.data);

      if (doctorProfile?._id) {
        const tokenRes = await api.get(`/tokens/${doctorProfile._id}/${today}`);
        setQueueData(tokenRes.data);
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load doctor dashboard.');
    } finally {
      setLoading(false);
    }
  }, [today, doctorProfile?._id]);

  useEffect(() => {
    fetchDashboard();
  }, [fetchDashboard]);

  // Listen for real-time queue, appointment, and approval updates
  useEffect(() => {
    if (!socket || !doctorProfile?._id) return;

    socket.emit('joinDoctorQueue', { doctorId: doctorProfile._id, date: today });

    const handleUpdate = () => fetchDashboard();
    const handleDoctorUpdate = (payload) => {
      if (!payload?.doctorId || payload.doctorId === doctorProfile._id) {
        refreshUser();
        fetchDashboard();
      }
    };

    socket.on('doctorAppointmentUpdated', handleUpdate);
    socket.on('tokenUpdated', handleUpdate);
    socket.on('nextPatientUpdated', handleUpdate);
    socket.on('doctorAvailabilityUpdated', handleUpdate);
    socket.on('doctorUpdated', handleDoctorUpdate);

    return () => {
      socket.off('doctorAppointmentUpdated', handleUpdate);
      socket.off('tokenUpdated', handleUpdate);
      socket.off('nextPatientUpdated', handleUpdate);
      socket.off('doctorAvailabilityUpdated', handleUpdate);
      socket.off('doctorUpdated', handleDoctorUpdate);
    };
  }, [socket, doctorProfile?._id, today, fetchDashboard, refreshUser]);

  const handleNextPatient = async () => {
    setError('');
    setMessage('');
    setAdvancing(true);

    try {
      const res = await api.put('/tokens/next', { date: today });
      setMessage(res.data.message);
      fetchDashboard();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to advance to next patient.');
    } finally {
      setAdvancing(false);
    }
  };

  // Partition doctor's appointments into the 4 required sections
  const todaysAll = allAppointments.filter((a) => a.appointmentDate === today);
  const todaysApproved = todaysAll
    .filter((a) => a.status === 'Approved')
    .sort((a, b) => (a.tokenNumber || 0) - (b.tokenNumber || 0));

  const upcomingPatients = allAppointments
    .filter((a) => a.appointmentDate > today && a.status === 'Approved')
    .sort((a, b) => a.appointmentDate.localeCompare(b.appointmentDate) || (a.tokenNumber || 0) - (b.tokenNumber || 0));

  const completedPatients = allAppointments
    .filter((a) => a.status === 'Completed')
    .sort((a, b) => b.appointmentDate.localeCompare(a.appointmentDate));

  const pendingTodayCount = todaysAll.filter((a) => a.status === 'Pending').length;
  const completedTodayCount = todaysAll.filter((a) => a.status === 'Completed').length;

  if (loading) return <div className="card">Loading doctor dashboard...</div>;

  return (
    <div>
      <div className="page-header">
        <div>
          <h2>Welcome, Dr. {user?.name}</h2>
          <p style={{ color: 'var(--text-muted)', fontSize: '0.92rem' }}>
            {doctorProfile?.specialization} • {doctorProfile?.qualification} • Today: {today}
          </p>
        </div>
        {availability?.todayStatus && (
          <StatusBadge status={availability.todayStatus.statusText} />
        )}
      </div>

      {doctorProfile && !doctorProfile.isApproved && (
        <div className="alert alert-error">
          Your doctor account is currently <strong>{doctorProfile.approvalStatus}</strong>. You will appear in the Patient Portal once an Admin approves your profile.
        </div>
      )}

      {message && <div className="alert alert-success">{message}</div>}
      {error && <div className="alert alert-error">{error}</div>}

      {/* Today's Statistics */}
      <div className="stats-grid">
        <div className="stat-card">
          <div className="stat-label">Today&apos;s Appointments</div>
          <div className="stat-value">{todaysAll.length}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Pending Approval Today</div>
          <div className="stat-value">{pendingTodayCount}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Approved in Today&apos;s Queue</div>
          <div className="stat-value">{todaysApproved.length}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Completed Today</div>
          <div className="stat-value">{completedTodayCount}</div>
        </div>
      </div>

      {/* Section 1: Currently Attending */}
      <div className="token-highlight-grid">
        <div className="token-card">
          <div style={{ fontSize: '0.9rem', opacity: 0.9 }}>Currently Attending</div>
          <div className="token-number">
            {queueData?.currentlyAttendingToken
              ? `#${queueData.currentlyAttendingToken}`
              : 'None'}
          </div>
          {queueData?.currentlyAttendingAppointment ? (
            <div style={{ fontSize: '0.92rem' }}>
              <div>
                <strong>{queueData.currentlyAttendingAppointment.patientId?.name}</strong>
                {' • '}Phone: {queueData.currentlyAttendingAppointment.patientId?.phone}
              </div>
              <div style={{ opacity: 0.9, marginTop: '4px' }}>
                Reason: {queueData.currentlyAttendingAppointment.reason}
              </div>
            </div>
          ) : (
            <div style={{ fontSize: '0.9rem', opacity: 0.9 }}>
              Click &quot;Next Patient&quot; to begin attending today&apos;s queue.
            </div>
          )}
        </div>

        <div className="token-card secondary">
          <div style={{ fontSize: '0.9rem', color: 'var(--text-muted)' }}>Next Patient Token</div>
          <div className="token-number" style={{ color: 'var(--primary)' }}>
            {queueData?.nextPatientToken ? `#${queueData.nextPatientToken}` : '—'}
          </div>
          <div style={{ fontSize: '0.9rem', color: 'var(--text-muted)', marginBottom: '12px' }}>
            {queueData?.nextPatientToken
              ? `${queueData.waitingCount} patient(s) waiting in queue`
              : 'No more patients waiting.'}
          </div>
          <button
            onClick={handleNextPatient}
            disabled={advancing}
            className="btn btn-primary"
          >
            {advancing ? 'Updating...' : 'Next Patient'}
          </button>
        </div>
      </div>

      {/* Section 2: Today's Patients */}
      <div className="card">
        <h3 className="card-title">Today&apos;s Patients ({todaysApproved.length})</h3>
        {todaysApproved.length === 0 ? (
          <p style={{ color: 'var(--text-muted)' }}>No approved patients in today&apos;s queue.</p>
        ) : (
          <div className="table-wrapper">
            <table>
              <thead>
                <tr>
                  <th>Token</th>
                  <th>Patient Name</th>
                  <th>Appointment Date</th>
                  <th>Reason</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {todaysApproved.map((appt) => (
                  <tr key={appt._id}>
                    <td><strong>#{appt.tokenNumber}</strong></td>
                    <td>{appt.patientId?.name}</td>
                    <td>{appt.appointmentDate}</td>
                    <td>{appt.reason}</td>
                    <td>
                      <StatusBadge
                        status={appt.isCurrentlyAttending ? 'Currently Attending' : appt.status}
                      />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Section 3: Upcoming Patients */}
      <div className="card">
        <h3 className="card-title">Upcoming Patients ({upcomingPatients.length})</h3>
        {upcomingPatients.length === 0 ? (
          <p style={{ color: 'var(--text-muted)' }}>No upcoming approved patients.</p>
        ) : (
          <div className="table-wrapper">
            <table>
              <thead>
                <tr>
                  <th>Token</th>
                  <th>Patient Name</th>
                  <th>Appointment Date</th>
                  <th>Reason</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {upcomingPatients.map((appt) => (
                  <tr key={appt._id}>
                    <td><strong>#{appt.tokenNumber}</strong></td>
                    <td>{appt.patientId?.name}</td>
                    <td>{appt.appointmentDate}</td>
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

      {/* Section 4: Completed Patients */}
      <div className="card">
        <h3 className="card-title">Completed Patients ({completedPatients.length})</h3>
        {completedPatients.length === 0 ? (
          <p style={{ color: 'var(--text-muted)' }}>No completed appointments yet.</p>
        ) : (
          <div className="table-wrapper">
            <table>
              <thead>
                <tr>
                  <th>Token</th>
                  <th>Patient Name</th>
                  <th>Appointment Date</th>
                  <th>Reason</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {completedPatients.map((appt) => (
                  <tr key={appt._id}>
                    <td><strong>#{appt.tokenNumber}</strong></td>
                    <td>{appt.patientId?.name}</td>
                    <td>{appt.appointmentDate}</td>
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

export default DoctorDashboard;
