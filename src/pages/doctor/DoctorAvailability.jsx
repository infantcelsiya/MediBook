import React, { useEffect, useState } from 'react';
import api from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { getLocalTodayDate } from '../../utils/date';
import StatusBadge from '../../components/StatusBadge';

const DoctorAvailability = () => {
  const { socket } = useAuth();
  const today = getLocalTodayDate();

  const [todayStatus, setTodayStatus] = useState(null);
  const [records, setRecords] = useState([]);
  const [unavailableReason, setUnavailableReason] = useState('');
  const [leaveStartDate, setLeaveStartDate] = useState('');
  const [leaveEndDate, setLeaveEndDate] = useState('');
  const [leaveReason, setLeaveReason] = useState('');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  const fetchAvailability = async () => {
    try {
      const res = await api.get('/doctors/my-availability');
      setTodayStatus(res.data.todayStatus);
      setRecords(res.data.records || []);
    } catch (err) {
      setError('Failed to load availability.');
    }
  };

  useEffect(() => {
    fetchAvailability();
  }, []);

  useEffect(() => {
    if (!socket) return;
    socket.on('doctorAvailabilityUpdated', fetchAvailability);
    return () => socket.off('doctorAvailabilityUpdated', fetchAvailability);
  }, [socket]);

  const handleToggleToday = async (isAvailable) => {
    setError('');
    setMessage('');
    try {
      const res = await api.put('/doctors/availability', {
        date: today,
        isAvailable,
        reason: isAvailable ? '' : unavailableReason || 'Doctor Unavailable Today',
      });
      setMessage(res.data.message);
      setUnavailableReason('');
      fetchAvailability();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to update availability.');
    }
  };

  const handleAddLeave = async (e) => {
    e.preventDefault();
    setError('');
    setMessage('');
    try {
      const res = await api.post('/doctors/leave', {
        leaveStartDate,
        leaveEndDate,
        leaveReason,
      });
      setMessage(res.data.message);
      setLeaveStartDate('');
      setLeaveEndDate('');
      setLeaveReason('');
      fetchAvailability();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to schedule leave.');
    }
  };

  return (
    <div>
      <div className="page-header">
        <h2>Availability & Leave Management</h2>
        {todayStatus && <StatusBadge status={todayStatus.statusText} />}
      </div>

      {message && <div className="alert alert-success">{message}</div>}
      {error && <div className="alert alert-error">{error}</div>}

      {/* Today's Availability */}
      <div className="card">
        <h3 className="card-title">Today&apos;s Availability ({today})</h3>
        <div className="form-group" style={{ maxWidth: '420px' }}>
          <label>Reason (if marking unavailable today)</label>
          <input
            type="text"
            className="form-control"
            placeholder="e.g., Emergency surgery / Personal"
            value={unavailableReason}
            onChange={(e) => setUnavailableReason(e.target.value)}
          />
        </div>
        <div style={{ display: 'flex', gap: '12px', flexWrap: 'wrap' }}>
          <button
            onClick={() => handleToggleToday(true)}
            className="btn btn-success"
          >
            Available Today
          </button>
          <button
            onClick={() => handleToggleToday(false)}
            className="btn btn-danger"
          >
            Unavailable Today
          </button>
        </div>
      </div>

      {/* Long Leave Management */}
      <div className="card">
        <h3 className="card-title">Schedule Long Leave</h3>
        <form onSubmit={handleAddLeave}>
          <div className="form-row">
            <div className="form-group">
              <label>Leave Start Date</label>
              <input
                type="date"
                className="form-control"
                min={today}
                value={leaveStartDate}
                onChange={(e) => setLeaveStartDate(e.target.value)}
                required
              />
            </div>
            <div className="form-group">
              <label>Leave End Date</label>
              <input
                type="date"
                className="form-control"
                min={leaveStartDate || today}
                value={leaveEndDate}
                onChange={(e) => setLeaveEndDate(e.target.value)}
                required
              />
            </div>
          </div>

          <div className="form-group">
            <label>Reason for Leave</label>
            <input
              type="text"
              className="form-control"
              placeholder="e.g., Annual conference / Vacation"
              value={leaveReason}
              onChange={(e) => setLeaveReason(e.target.value)}
              required
            />
          </div>

          <button type="submit" className="btn btn-primary">
            Save Leave Schedule
          </button>
        </form>
      </div>

      {/* History */}
      <div className="card">
        <h3 className="card-title">Availability Overrides & Scheduled Leaves</h3>
        {records.length === 0 ? (
          <p style={{ color: 'var(--text-muted)' }}>No overrides or leaves recorded.</p>
        ) : (
          <div className="table-wrapper">
            <table>
              <thead>
                <tr>
                  <th>Type</th>
                  <th>Date / Range</th>
                  <th>Status</th>
                  <th>Reason</th>
                </tr>
              </thead>
              <tbody>
                {records.map((rec) => (
                  <tr key={rec._id}>
                    <td>{rec.leaveStartDate ? 'Long Leave' : 'Daily Override'}</td>
                    <td>
                      {rec.leaveStartDate
                        ? `${rec.leaveStartDate} to ${rec.leaveEndDate}`
                        : rec.date}
                    </td>
                    <td>
                      <StatusBadge
                        status={rec.isAvailable ? 'Available' : 'Unavailable'}
                      />
                    </td>
                    <td>{rec.leaveReason || '—'}</td>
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

export default DoctorAvailability;
