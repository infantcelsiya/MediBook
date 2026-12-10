import React from 'react';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const PatientLayout = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <div className="portal-layout">
      <aside className="sidebar patient-sidebar">
        <div className="sidebar-brand">
          MediQueue
          <span className="sidebar-role">Patient Portal</span>
        </div>

        <nav className="sidebar-nav">
          <NavLink to="/patient/dashboard" className="nav-link">
            Dashboard & Live Token
          </NavLink>
          <NavLink to="/patient/doctors" className="nav-link">
            Find Doctors
          </NavLink>
          <NavLink to="/patient/book" className="nav-link">
            Book Appointment
          </NavLink>
        </nav>

        <div className="sidebar-footer">
          <div className="sidebar-user">
            Signed in as <strong>{user?.name}</strong>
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

export default PatientLayout;
