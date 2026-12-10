import React from 'react';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const AdminLayout = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <div className="portal-layout">
      <aside className="sidebar admin-sidebar">
        <div className="sidebar-brand">
          MediQueue
          <span className="sidebar-role">Admin Portal</span>
        </div>

        <nav className="sidebar-nav">
          <NavLink to="/admin/dashboard" className="nav-link">
            Live Hospital Dashboard
          </NavLink>
          <NavLink to="/admin/doctors" className="nav-link">
            Doctor Management
          </NavLink>
          <NavLink to="/admin/appointments" className="nav-link">
            Appointment Verification
          </NavLink>
          <NavLink to="/admin/patients" className="nav-link">
            Patients Directory
          </NavLink>
        </nav>

        <div className="sidebar-footer">
          <div className="sidebar-user">
            Admin: <strong>{user?.name}</strong>
          </div>
          <button onClick={handleLogout} className="btn btn-outline btn-sm" style={{ width: '100%', color: '#fff', borderColor: 'rgba(255,255,255,0.4)' }}>
            Logout
          </button>
        </div>
      </aside>

      <main className="main-content">
        <Outlet />
      </main>
    </div>
  );
};

export default AdminLayout;
