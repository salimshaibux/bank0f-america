import React, { useState } from 'react';
import { Key, X, Eye, EyeOff, CheckCircle2, AlertCircle } from 'lucide-react';
import Button from './Button';
import Input from './Input';

export default function AdminChangePasswordModal({
  isOpen,
  onClose,
  isFirstLoginPrompt = false,
  userEmail = '',
  onSuccess,
  onDismissFirstLogin,
}) {
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showCurrent, setShowCurrent] = useState(false);
  const [showNew, setShowNew] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  if (!isOpen) return null;

  const resetAndClose = () => {
    setCurrentPassword('');
    setNewPassword('');
    setConfirmPassword('');
    setError('');
    setSuccess('');
    if (onClose) onClose();
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    if (!isFirstLoginPrompt && !currentPassword.trim()) {
      setError('Please enter your current password.');
      return;
    }
    if (!newPassword || newPassword.trim().length < 6) {
      setError('New password must be at least 6 characters long.');
      return;
    }
    if (newPassword.trim() !== confirmPassword.trim()) {
      setError('New passwords do not match.');
      return;
    }

    setLoading(true);
    try {
      const payload = {
        newPassword: newPassword.trim(),
        ...(isFirstLoginPrompt ? {} : { currentPassword: currentPassword.trim() }),
      };

      const res = await fetch('/api/admin/change-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await res.json().catch(() => ({}));

      if (!res.ok) {
        setError(data.message || 'Failed to update password.');
        setLoading(false);
        return;
      }

      setSuccess('Your administrator password has been updated successfully.');
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      if (onSuccess) onSuccess(data);
      setTimeout(() => {
        setSuccess('');
        if (onClose) onClose();
      }, 1200);
    } catch (_) {
      setError('Network error while updating password.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-60 p-4 animate-fade-in">
      <div className="bg-white rounded-card shadow-bank-lg max-w-md w-full p-6 relative border-t-4 border-[#012169]">
        <div className="flex justify-between items-center pb-4 border-b border-neutral-200 mb-4">
          <div className="flex items-center space-x-2.5">
            <div className="w-9 h-9 rounded-lg bg-blue-50 border border-blue-200 flex items-center justify-center text-[#012169]">
              <Key className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-lg font-bold text-[#012169]">
                {isFirstLoginPrompt
                  ? 'Welcome! Set Your New Password'
                  : 'Change Administrator Password'}
              </h3>
              <p className="text-xs text-neutral-500">
                {isFirstLoginPrompt
                  ? 'First-time login security setup'
                  : 'Update your administrator login password'}
              </p>
            </div>
          </div>
          {!isFirstLoginPrompt && (
            <button
              type="button"
              onClick={resetAndClose}
              className="text-neutral-400 hover:text-neutral-600"
            >
              <X className="w-5 h-5" />
            </button>
          )}
        </div>

        {isFirstLoginPrompt && userEmail && (
          <div className="p-3 rounded-bank bg-blue-50/80 border border-blue-200 text-xs text-neutral-700 mb-4 leading-relaxed">
            Your administrator account (<span className="font-semibold text-[#012169]">{userEmail}</span>) was provisioned with a temporary password. You can set your personal password now, or keep your current one.
          </div>
        )}

        {error && (
          <div className="mb-4 p-3 rounded-bank bg-red-50 border border-red-200 text-xs text-red-700 flex items-start space-x-2">
            <AlertCircle className="w-4 h-4 flex-shrink-0 mt-0.5 text-[#E31837]" />
            <span>{error}</span>
          </div>
        )}

        {success && (
          <div className="mb-4 p-3 rounded-bank bg-emerald-50 border border-emerald-200 text-xs text-emerald-800 flex items-start space-x-2">
            <CheckCircle2 className="w-4 h-4 flex-shrink-0 mt-0.5 text-emerald-600" />
            <span>{success}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          {!isFirstLoginPrompt && (
            <div>
              <label className="block text-xs font-semibold text-neutral-700 mb-1">
                Current Password *
              </label>
              <div className="relative">
                <Input
                  type={showCurrent ? 'text' : 'password'}
                  required
                  placeholder="Enter your current password"
                  value={currentPassword}
                  onChange={(e) => setCurrentPassword(e.target.value)}
                  className="pr-10"
                />
                <button
                  type="button"
                  onClick={() => setShowCurrent((p) => !p)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-neutral-400 hover:text-neutral-600"
                  tabIndex={-1}
                >
                  {showCurrent ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>
          )}

          <div>
            <label className="block text-xs font-semibold text-neutral-700 mb-1">
              New Password *
            </label>
            <div className="relative">
              <Input
                type={showNew ? 'text' : 'password'}
                required
                minLength={6}
                placeholder="Enter new password (min. 6 characters)"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                className="pr-10"
              />
              <button
                type="button"
                onClick={() => setShowNew((p) => !p)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-neutral-400 hover:text-neutral-600"
                tabIndex={-1}
              >
                {showNew ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-neutral-700 mb-1">
              Confirm New Password *
            </label>
            <Input
              type={showNew ? 'text' : 'password'}
              required
              minLength={6}
              placeholder="Re-enter your new password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
            />
          </div>

          <div className="flex justify-end gap-2.5 pt-4 border-t border-neutral-200">
            {isFirstLoginPrompt ? (
              <Button
                variant="secondary"
                type="button"
                disabled={loading}
                onClick={onDismissFirstLogin}
                className="text-xs"
              >
                Keep Current Password
              </Button>
            ) : (
              <Button
                variant="secondary"
                type="button"
                disabled={loading}
                onClick={resetAndClose}
                className="text-xs"
              >
                Cancel
              </Button>
            )}
            <Button type="submit" disabled={loading} className="text-xs">
              {loading ? 'Updating...' : 'Save New Password'}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
