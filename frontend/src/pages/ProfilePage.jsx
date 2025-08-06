import React, { useState, useEffect } from 'react';
import { authAPI, customerAPI } from '../services/api';
import toast from 'react-hot-toast';

export default function ProfilePage() {
  const [profile, setProfile] = useState({ name: '', email: '', phone: '' });
  const [passwords, setPasswords] = useState({ currentPassword: '', newPassword: '', confirmPassword: ''});
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const loadProfile = async () => {
      try {
        const res = await authAPI.getProfile();
        setProfile(res.data);
      } catch {
        toast.error('Failed to load profile');
      }
    };
    loadProfile();
  }, []);

  const handleProfileChange = e => setProfile(prev => ({ ...prev, [e.target.name]: e.target.value }));

  const handlePasswordChange = e => setPasswords(prev => ({ ...prev, [e.target.name]: e.target.value }));

  const updateProfile = async e => {
    e.preventDefault();
    setLoading(true);
    try {
      await customerAPI.updateProfile(profile);
      toast.success('Profile updated successfully');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Update failed');
    } finally {
      setLoading(false);
    }
  };

  const changePassword = async e => {
    e.preventDefault();
    if (passwords.newPassword !== passwords.confirmPassword) {
      toast.error('New passwords do not match');
      return;
    }
    setLoading(true);
    try {
      await authAPI.changePassword({ currentPassword: passwords.currentPassword, newPassword: passwords.newPassword });
      toast.success('Password changed successfully');
      setPasswords({ currentPassword: '', newPassword: '', confirmPassword: '' });
    } catch (err) {
      toast.error(err.response?.data?.message || 'Password change failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-xl mx-auto p-6 bg-white rounded shadow mt-8">
      <h1 className="text-2xl font-semibold mb-4">My Profile</h1>
      <form onSubmit={updateProfile} className="space-y-4">
        <InputField label="Name" name="name" value={profile.name} onChange={handleProfileChange} required />
        <InputField label="Email" name="email" value={profile.email} onChange={() => {}} disabled />
        <InputField label="Phone" name="phone" value={profile.phone} onChange={handleProfileChange} required />
        <button type="submit" disabled={loading} className="bg-blue-600 text-white px-4 py-2 rounded hover:bg-blue-700 disabled:opacity-50">Update Profile</button>
      </form>

      <hr className="my-8" />

      <h2 className="text-xl font-semibold mb-4">Change Password</h2>
      <form onSubmit={changePassword} className="space-y-4">
        <InputField label="Current Password" type="password" name="currentPassword" value={passwords.currentPassword} onChange={handlePasswordChange} required />
        <InputField label="New Password" type="password" name="newPassword" value={passwords.newPassword} onChange={handlePasswordChange} required />
        <InputField label="Confirm Password" type="password" name="confirmPassword" value={passwords.confirmPassword} onChange={handlePasswordChange} required />
        <button type="submit" disabled={loading} className="bg-green-600 text-white px-4 py-2 rounded hover:bg-green-700 disabled:opacity-50">Change Password</button>
      </form>
    </div>
  );
}

function InputField({ label, type = 'text', name, value, onChange, required = false, disabled = false }) {
  return (
    <div>
      <label className="block font-semibold mb-1" htmlFor={name}>
        {label} {required && <span className="text-red-600">*</span>}
      </label>
      <input
        id={name}
        type={type}
        name={name}
        value={value}
        onChange={onChange}
        required={required}
        disabled={disabled}
        className={`w-full p-2 border rounded ${disabled ? 'bg-gray-100 cursor-not-allowed' : 'border-gray-300'}`}
      />
    </div>
  );
}
