import React from 'react';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const DoctorLayout = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <div className="portal-layout">
      <aside className="sidebar doctor-sidebar">
        <div className="sidebar-brand">
          MediQueue
          <span className="sidebar-role">Doctor Portal</span>
        </div>

        <nav className="sidebar-nav">
          <NavLink to="/doctor/dashboard" className="nav-link">
            Dashboard & Queue
          </NavLink>
          <NavLink to="/doctor/appointments" className="nav-link">
            Manage Appointments
          </NavLink>
          <NavLink to="/doctor/availability" className="nav-link">
            Availability & Leave
          </NavLink>
        </nav>

        <div className="sidebar-footer">
          <div className="sidebar-user">
            Dr. <strong>{user?.name}</strong>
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

export default DoctorLayout;
