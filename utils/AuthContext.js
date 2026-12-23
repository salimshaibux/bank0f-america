'use client';

import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';

const SESSION_COOKIE_MAX_AGE_SECONDS = 30 * 60; // 30 minutes

// Helper function to set a cookie (accepts maxAge in seconds; negative clears the cookie)
const setCookie = (name, value, maxAgeSeconds = SESSION_COOKIE_MAX_AGE_SECONDS) => {
  if (maxAgeSeconds < 0) {
    document.cookie = name + '=; Max-Age=0; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/';
    return;
  }
  const date = new Date(Date.now() + maxAgeSeconds * 1000);
  document.cookie =
    name +
    '=' +
    encodeURIComponent(value || '') +
    `; Max-Age=${maxAgeSeconds}; expires=${date.toUTCString()}; path=/; SameSite=Lax`;
};

// Helper function to get a cookie
const getCookie = (name) => {
  const nameEQ = name + '=';
  const ca = document.cookie.split(';');
  for (let i = 0; i < ca.length; i++) {
    let c = ca[i];
    while (c.charAt(0) === ' ') c = c.substring(1, c.length);
    if (c.indexOf(nameEQ) === 0) {
      const raw = c.substring(nameEQ.length, c.length);
      try {
        return decodeURIComponent(raw);
      } catch {
        return raw;
      }
    }
  }
  return null;
};

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const storedAuthStatus = getCookie('isAuthenticated');
    const storedUserData = getCookie('user');

    if (storedAuthStatus === 'true' && storedUserData) {
      try {
        const parsed = JSON.parse(storedUserData);
        setUser(parsed);
        setIsAuthenticated(true);
        if (typeof window !== 'undefined') {
          if (parsed.allowedPages && Array.isArray(parsed.allowedPages)) {
            localStorage.setItem('bank_allowed_pages', JSON.stringify(parsed.allowedPages));
          }
          if (parsed.lockedPages && Array.isArray(parsed.lockedPages)) {
            localStorage.setItem('bank_locked_pages', JSON.stringify(parsed.lockedPages));
          }
        }
      } catch (e) {
        console.error("Failed to parse user data from cookies", e);
        setCookie('user', '', -1);
        setCookie('isAuthenticated', '', -1);
      }
    }
    setLoading(false);
  }, []);

  const login = (userData) => {
    setUser(userData);
    setIsAuthenticated(true);
    setCookie('isAuthenticated', 'true', SESSION_COOKIE_MAX_AGE_SECONDS);
    setCookie('user', JSON.stringify(userData), SESSION_COOKIE_MAX_AGE_SECONDS);
    if (typeof window !== 'undefined') {
      try {
        localStorage.setItem('bank_last_activity', String(Date.now()));
        if (userData?.allowedPages && Array.isArray(userData.allowedPages)) {
          localStorage.setItem('bank_allowed_pages', JSON.stringify(userData.allowedPages));
        }
        if (userData?.lockedPages && Array.isArray(userData.lockedPages)) {
          localStorage.setItem('bank_locked_pages', JSON.stringify(userData.lockedPages));
        }
      } catch (_) {}
    }
  };

  const updateUser = useCallback((fields) => {
    setUser((prev) => {
      const updated = { ...(prev || {}), ...fields };
      setCookie('user', JSON.stringify(updated), SESSION_COOKIE_MAX_AGE_SECONDS);
      if (typeof window !== 'undefined') {
        try {
          if (updated.allowedPages && Array.isArray(updated.allowedPages)) {
            localStorage.setItem('bank_allowed_pages', JSON.stringify(updated.allowedPages));
          }
          if (updated.lockedPages && Array.isArray(updated.lockedPages)) {
            localStorage.setItem('bank_locked_pages', JSON.stringify(updated.lockedPages));
          }
        } catch (_) {}
      }
      return updated;
    });
  }, []);

  const logout = async () => {
    setUser(null);
    setIsAuthenticated(false);
    setCookie('isAuthenticated', '', -1);
    setCookie('user', '', -1);
    if (typeof window !== 'undefined') {
      try {
        localStorage.removeItem('bank_allowed_pages');
        localStorage.removeItem('bank_locked_pages');
        localStorage.removeItem('bank_last_activity');
      } catch (_) {}
    }
    try {
      await fetch('/api/auth/logout', { method: 'POST', cache: 'no-store' });
    } catch (_) {}
  };

  return (
    <AuthContext.Provider value={{ user, isAuthenticated, loading, login, logout, updateUser }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
