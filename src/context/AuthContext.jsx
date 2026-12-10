import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import api from '../services/api';
import { connectSocket, disconnectSocket } from '../services/socket';

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [doctorProfile, setDoctorProfile] = useState(null);
  const [token, setToken] = useState(localStorage.getItem('token'));
  const [socket, setSocket] = useState(null);
  const [loading, setLoading] = useState(true);

  // Load current user on app startup if a token exists in localStorage
  useEffect(() => {
    const loadUser = async () => {
      if (!token) {
        setSocket(null);
        setLoading(false);
        return;
      }

      try {
        const res = await api.get('/auth/me');
        setUser(res.data.user);
        setDoctorProfile(res.data.doctorProfile || null);
        const s = connectSocket(token);
        setSocket(s);
      } catch (error) {
        localStorage.removeItem('token');
        setToken(null);
        setUser(null);
        setDoctorProfile(null);
        setSocket(null);
      } finally {
        setLoading(false);
      }
    };

    loadUser();
  }, [token]);

  const login = async (email, password) => {
    const res = await api.post('/auth/login', { email, password });
    const { token: newToken, user: loggedInUser, doctorProfile: docProf } = res.data;

    localStorage.setItem('token', newToken);
    setToken(newToken);
    setUser(loggedInUser);
    setDoctorProfile(docProf || null);
    const s = connectSocket(newToken);
    setSocket(s);

    return res.data;
  };

  const registerPatient = async (formData) => {
    const res = await api.post('/auth/register', formData);
    const { token: newToken, user: newUser } = res.data;

    localStorage.setItem('token', newToken);
    setToken(newToken);
    setUser(newUser);
    setDoctorProfile(null);
    const s = connectSocket(newToken);
    setSocket(s);

    return res.data;
  };

  const registerDoctor = async (formData) => {
    const res = await api.post('/doctors/register', formData);
    const { token: newToken, user: newUser, doctorProfile: docProf } = res.data;

    localStorage.setItem('token', newToken);
    setToken(newToken);
    setUser(newUser);
    setDoctorProfile(docProf || null);
    const s = connectSocket(newToken);
    setSocket(s);

    return res.data;
  };

  const registerAdmin = async (formData) => {
    const res = await api.post('/auth/register-admin', formData);
    const { token: newToken, user: newUser } = res.data;

    localStorage.setItem('token', newToken);
    setToken(newToken);
    setUser(newUser);
    setDoctorProfile(null);
    const s = connectSocket(newToken);
    setSocket(s);

    return res.data;
  };

  const logout = () => {
    localStorage.removeItem('token');
    setToken(null);
    setUser(null);
    setDoctorProfile(null);
    setSocket(null);
    disconnectSocket();
  };

  const refreshUser = useCallback(async () => {
    if (!token) return;
    try {
      const res = await api.get('/auth/me');
      setUser(res.data.user);
      setDoctorProfile(res.data.doctorProfile || null);
    } catch (err) {
      // Ignore refresh errors
    }
  }, [token]);

  return (
    <AuthContext.Provider
      value={{
        user,
        doctorProfile,
        token,
        socket,
        loading,
        login,
        registerPatient,
        registerDoctor,
        registerAdmin,
        logout,
        refreshUser,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);
