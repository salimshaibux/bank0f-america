'use client';

import { useEffect, useRef, useCallback } from 'react';
import { useAuth } from '../utils/AuthContext';

// Banking standard: 15 minutes of inactivity automatically signs out user, admin, or superadmin
const DEFAULT_INACTIVITY_TIMEOUT_SECONDS = 15 * 60; // 900 seconds (15 minutes)
const LAST_ACTIVITY_STORAGE_KEY = 'bank_last_activity';

export default function InactivityTracker() {
  const { isAuthenticated, user, logout } = useAuth();
  const lastActivityRef = useRef(Date.now());
  const isLoggingOutRef = useRef(false);

  const timeoutSec =
    Number(process.env.NEXT_PUBLIC_INACTIVITY_TIMEOUT_SECONDS) ||
    DEFAULT_INACTIVITY_TIMEOUT_SECONDS;

  const performAutoSignOut = useCallback(async () => {
    if (isLoggingOutRef.current) return;
    isLoggingOutRef.current = true;
    try {
      await logout();
    } catch (_) {}
    if (typeof window !== 'undefined') {
      window.location.href = '/login?reason=timeout';
    }
  }, [logout]);

  const checkInactivity = useCallback(() => {
    if (!isAuthenticated || !user || isLoggingOutRef.current) return;

    let lastActive = lastActivityRef.current;
    try {
      const stored = localStorage.getItem(LAST_ACTIVITY_STORAGE_KEY);
      if (stored) {
        const parsed = Number(stored);
        if (!Number.isNaN(parsed) && parsed > 0) {
          lastActive = Math.min(lastActive, parsed);
        }
      }
    } catch (_) {}

    const idleSeconds = Math.floor((Date.now() - lastActive) / 1000);
    if (idleSeconds >= timeoutSec) {
      performAutoSignOut();
    }
  }, [isAuthenticated, user, timeoutSec, performAutoSignOut]);

  useEffect(() => {
    if (!isAuthenticated || !user) return;

    isLoggingOutRef.current = false;

    // Check immediately on mount in case the user returned after closing browser/tab
    try {
      const stored = localStorage.getItem(LAST_ACTIVITY_STORAGE_KEY);
      if (stored) {
        const parsed = Number(stored);
        if (!Number.isNaN(parsed) && parsed > 0) {
          const idleOnReturn = Math.floor((Date.now() - parsed) / 1000);
          if (idleOnReturn >= timeoutSec) {
            performAutoSignOut();
            return;
          }
        }
      }
      const now = Date.now();
      lastActivityRef.current = now;
      localStorage.setItem(LAST_ACTIVITY_STORAGE_KEY, String(now));
    } catch (_) {
      lastActivityRef.current = Date.now();
    }

    let lastWrite = Date.now();
    const handleUserActivity = () => {
      if (isLoggingOutRef.current) return;
      const now = Date.now();
      lastActivityRef.current = now;
      if (now - lastWrite >= 5000) {
        lastWrite = now;
        try {
          localStorage.setItem(LAST_ACTIVITY_STORAGE_KEY, String(now));
        } catch (_) {}
      }
    };

    const handleVisibilityOrFocus = () => {
      if (document.visibilityState === 'visible' || document.hasFocus()) {
        checkInactivity();
      }
    };

    const events = ['mousemove', 'mousedown', 'keydown', 'scroll', 'touchstart', 'click'];
    events.forEach((event) => {
      window.addEventListener(event, handleUserActivity, { passive: true });
    });
    document.addEventListener('visibilitychange', handleVisibilityOrFocus);
    window.addEventListener('focus', handleVisibilityOrFocus);

    const interval = setInterval(checkInactivity, 5000);

    return () => {
      clearInterval(interval);
      events.forEach((event) => {
        window.removeEventListener(event, handleUserActivity);
      });
      document.removeEventListener('visibilitychange', handleVisibilityOrFocus);
      window.removeEventListener('focus', handleVisibilityOrFocus);
    };
  }, [isAuthenticated, user?.id, timeoutSec, checkInactivity, performAutoSignOut]);

  return null;
}
