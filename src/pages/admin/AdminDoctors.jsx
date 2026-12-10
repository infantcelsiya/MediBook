import React, { useEffect, useState, useCallback } from 'react';
import api from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import StatusBadge from '../../components/StatusBadge';

const AdminDoctors = () => {
  const { socket } = useAuth();
  const [doctors, setDoctors] = useState([]);
  const [editingDoc, setEditingDoc] = useState(null);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  const fetchDoctors = useCallback(async () => {
    try {
      const res = await api.get('/admin/doctors');
      setDoctors(res.data.doctors || []);
    } catch (err) {
      setError('Failed to load doctors.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchDoctors();
  }, [fetchDoctors]);

  useEffect(() => {
    if (!socket) return;
    socket.on('doctorUpdated', fetchDoctors);
    socket.on('doctorAvailabilityUpdated', fetchDoctors);
    socket.on('dashboardUpdated', fetchDoctors);
    return () => {
      socket.off('doctorUpdated', fetchDoctors);
      socket.off('doctorAvailabilityUpdated', fetchDoctors);
      socket.off('dashboardUpdated', fetchDoctors);
    };
  }, [socket, fetchDoctors]);

  const handleAction = async (url, successMsg) => {
    setError('');
    setMessage('');
    try {
      await api.put(url);
      setMessage(successMsg);
      fetchDoctors();
    } catch (err) {
      setError(err.response?.data?.message || 'Action failed.');
    }
  };

  const handleSaveEdit = async (e) => {
    e.preventDefault();
    setError('');
    setMessage('');
    try {
      await api.put(`/admin/doctors/${editingDoc._id}`, {
        specialization: editingDoc.specialization,
        qualification: editingDoc.qualification,
        experience: Number(editingDoc.experience),
        consultationFee: Number(editingDoc.consultationFee),
        maxAppointments: Number(editingDoc.maxAppointments),
      });
      setMessage('Doctor details updated.');
      setEditingDoc(null);
      fetchDoctors();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to update doctor.');
    }
  };

  if (loading) return <div className="card">Loading doctors...</div>;

  return (
    <div>
      <div className="page-header">
        <h2>Doctor Management</h2>
      </div>

      {message && <div className="alert alert-success">{message}</div>}
      {error && <div className="alert alert-error">{error}</div>}

      {editingDoc && (
        <div className="card">
          <h3 className="card-title">Edit Doctor: Dr. {editingDoc.userId?.name}</h3>
          <form onSubmit={handleSaveEdit}>
            <div className="form-row">
              <div className="form-group">
                <label>Specialization</label>
                <input
                  type="text"
                  className="form-control"
                  value={editingDoc.specialization}
                  onChange={(e) =>
                    setEditingDoc({ ...editingDoc, specialization: e.target.value })
                  }
                  required
                />
              </div>
              <div className="form-group">
                <label>Qualification</label>
                <input
                  type="text"
                  className="form-control"
                  value={editingDoc.qualification}
                  onChange={(e) =>
                    setEditingDoc({ ...editingDoc, qualification: e.target.value })
                  }
                  required
                />
              </div>
              <div className="form-group">
                <label>Experience (yrs)</label>
                <input
                  type="number"
                  className="form-control"
                  value={editingDoc.experience}
                  onChange={(e) =>
                    setEditingDoc({ ...editingDoc, experience: e.target.value })
                  }
                  required
                />
              </div>
              <div className="form-group">
                <label>Fee ($)</label>
                <input
                  type="number"
                  className="form-control"
                  value={editingDoc.consultationFee}
                  onChange={(e) =>
                    setEditingDoc({ ...editingDoc, consultationFee: e.target.value })
                  }
                  required
                />
              </div>
              <div className="form-group">
                <label>Max Daily Appts</label>
                <input
                  type="number"
                  className="form-control"
                  value={editingDoc.maxAppointments}
                  onChange={(e) =>
                    setEditingDoc({ ...editingDoc, maxAppointments: e.target.value })
                  }
                  required
                />
              </div>
            </div>
            <div style={{ display: 'flex', gap: '10px' }}>
              <button type="submit" className="btn btn-primary btn-sm">
                Save Changes
              </button>
              <button
                type="button"
                className="btn btn-outline btn-sm"
                onClick={() => setEditingDoc(null)}
              >
                Cancel
              </button>
            </div>
          </form>
        </div>
      )}

      <div className="card">
        {doctors.length === 0 ? (
          <p style={{ color: 'var(--text-muted)' }}>No doctors registered yet.</p>
        ) : (
          <div className="table-wrapper">
            <table>
              <thead>
                <tr>
                  <th>Name</th>
                  <th>Specialization</th>
                  <th>Fee / Cap</th>
                  <th>Approval</th>
                  <th>Active</th>
                  <th>Today&apos;s Availability</th>
                  <th>Leaves</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {doctors.map((doc) => (
                  <tr key={doc._id}>
                    <td>
                      <strong>Dr. {doc.userId?.name}</strong>
                      <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                        {doc.userId?.email}
                      </div>
                    </td>
                    <td>
                      {doc.specialization}
                      <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                        {doc.qualification} • {doc.experience} yrs
                      </div>
                    </td>
                    <td>
                      ${doc.consultationFee} / {doc.maxAppointments} max
                    </td>
                    <td>
                      <StatusBadge status={doc.approvalStatus} />
                    </td>
                    <td>
                      <StatusBadge status={doc.isActive ? 'Available' : 'Unavailable'} />
                    </td>
                    <td>
                      <StatusBadge
                        status={doc.todayAvailability?.statusText || 'Available'}
                      />
                    </td>
                    <td>
                      {doc.leaves && doc.leaves.length > 0
                        ? doc.leaves.map((l) => `${l.leaveStartDate}..${l.leaveEndDate}`).join(', ')
                        : 'None'}
                    </td>
                    <td>
                      <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
                        {doc.approvalStatus !== 'Approved' && (
                          <button
                            onClick={() =>
                              handleAction(`/admin/doctors/${doc._id}/approve`, 'Doctor approved.')
                            }
                            className="btn btn-success btn-sm"
                          >
                            Approve
                          </button>
                        )}
                        {doc.approvalStatus === 'Pending' && (
                          <button
                            onClick={() =>
                              handleAction(`/admin/doctors/${doc._id}/reject`, 'Doctor rejected.')
                            }
                            className="btn btn-danger btn-sm"
                          >
                            Reject
                          </button>
                        )}
                        <button
                          onClick={() => setEditingDoc(doc)}
                          className="btn btn-outline btn-sm"
                        >
                          Edit
                        </button>
                        <button
                          onClick={() =>
                            handleAction(
                              `/admin/doctors/${doc._id}/toggle-active`,
                              'Doctor active status updated.'
                            )
                          }
                          className="btn btn-outline btn-sm"
                        >
                          {doc.isActive ? 'Deactivate' : 'Activate'}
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
    </div>
  );
};

export default AdminDoctors;
