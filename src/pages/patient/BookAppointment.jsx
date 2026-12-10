import React, { useEffect, useState, useCallback } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import api from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { getLocalTodayDate } from '../../utils/date';
import StatusBadge from '../../components/StatusBadge';

const BookAppointment = () => {
  const { socket } = useAuth();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();

  const today = getLocalTodayDate();

  const [doctors, setDoctors] = useState([]);
  const [doctorId, setDoctorId] = useState(searchParams.get('doctorId') || '');
  const [appointmentDate, setAppointmentDate] = useState(today);
  const [reason, setReason] = useState('');
  const [slotInfo, setSlotInfo] = useState(null);
  const [checkingSlots, setCheckingSlots] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const fetchDoctors = useCallback(async () => {
    try {
      const res = await api.get('/doctors');
      const list = res.data.doctors || [];
      setDoctors(list);
      if (!doctorId && list.length > 0) {
        setDoctorId(list[0]._id);
      }
    } catch (err) {
      setError('Failed to load doctors list.');
    }
  }, [doctorId]);

  useEffect(() => {
    fetchDoctors();
  }, [fetchDoctors]);

  const checkSlots = useCallback(async () => {
    if (!doctorId || !appointmentDate) return;
    setCheckingSlots(true);
    setSlotInfo(null);
    try {
      const res = await api.get(`/appointments/slots/${doctorId}/${appointmentDate}`);
      setSlotInfo(res.data);
    } catch (err) {
      setSlotInfo(null);
    } finally {
      setCheckingSlots(false);
    }
  }, [doctorId, appointmentDate]);

  // Check available slots whenever doctorId or appointmentDate changes
  useEffect(() => {
    checkSlots();
  }, [checkSlots]);

  // Re-check slots and doctors if availability or doctor status changes in real time
  useEffect(() => {
    if (!socket) return;
    const handleSync = () => {
      fetchDoctors();
      checkSlots();
    };
    socket.on('doctorAvailabilityUpdated', handleSync);
    socket.on('doctorUpdated', handleSync);
    socket.on('appointmentUpdated', checkSlots);
    return () => {
      socket.off('doctorAvailabilityUpdated', handleSync);
      socket.off('doctorUpdated', handleSync);
      socket.off('appointmentUpdated', checkSlots);
    };
  }, [socket, fetchDoctors, checkSlots]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    setSubmitting(true);

    try {
      const res = await api.post('/appointments', {
        doctorId,
        appointmentDate,
        reason,
      });
      setSuccess(res.data.message || 'Appointment booked successfully!');
      setReason('');
      setTimeout(() => navigate('/patient/dashboard'), 1500);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to book appointment.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div>
      <div className="page-header">
        <h2>Book Appointment</h2>
      </div>

      <div className="card" style={{ maxWidth: '640px' }}>
        {error && <div className="alert alert-error">{error}</div>}
        {success && <div className="alert alert-success">{success}</div>}

        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label>Select Doctor</label>
            <select
              className="form-control"
              value={doctorId}
              onChange={(e) => setDoctorId(e.target.value)}
              required
            >
              <option value="">-- Choose a Doctor --</option>
              {doctors.map((doc) => (
                <option key={doc._id} value={doc._id}>
                  Dr. {doc.userId?.name} — {doc.specialization} (${doc.consultationFee})
                </option>
              ))}
            </select>
          </div>

          <div className="form-group">
            <label>Select Appointment Date</label>
            <input
              type="date"
              className="form-control"
              min={today}
              value={appointmentDate}
              onChange={(e) => setAppointmentDate(e.target.value)}
              required
            />
          </div>

          {/* Slot & Availability Preview */}
          {checkingSlots && (
            <div className="alert alert-info">Checking doctor availability and slots...</div>
          )}

          {slotInfo && (
            <div
              className={`alert ${slotInfo.available ? 'alert-info' : 'alert-error'}`}
              style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '8px' }}
            >
              <div>
                <strong>Status:</strong> <StatusBadge status={slotInfo.statusText} />
                {slotInfo.reason && <div style={{ marginTop: '4px' }}>{slotInfo.reason}</div>}
                {slotInfo.available && (
                  <div style={{ marginTop: '4px' }}>
                    <strong>Available Slots:</strong> {slotInfo.remainingSlots} / {slotInfo.maxAppointments} •{' '}
                    <strong>Hours:</strong> {slotInfo.workingHours?.start} - {slotInfo.workingHours?.end}
                  </div>
                )}
              </div>
            </div>
          )}

          <div className="form-group">
            <label>Reason for Consultation</label>
            <textarea
              className="form-control"
              rows={3}
              placeholder="Briefly describe your symptoms or reason for visit..."
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              required
            />
          </div>

          <button
            type="submit"
            className="btn btn-primary"
            disabled={submitting || !slotInfo?.available}
          >
            {submitting ? 'Submitting Request...' : 'Submit Appointment Request'}
          </button>
        </form>
      </div>
    </div>
  );
};

export default BookAppointment;
