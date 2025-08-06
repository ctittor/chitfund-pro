import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { authAPI, chitAPI } from '../services/api';
import toast from 'react-hot-toast';

export default function RegisterPage() {
  const navigate = useNavigate();

  const [form, setForm] = useState({
    name: '',
    email: '',
    phone: '',
    chitNumber: '',
    password: '',
    confirmPassword: '',
  });

  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(false);
  const [checkingChit, setCheckingChit] = useState(false);
  const [chitValid, setChitValid] = useState(null);

  const validateChitNumber = async (number) => {
    setCheckingChit(true);
    try {
      const res = await chitAPI.getAll({ filter: number });
      if (res.data && res.data.length === 1) {
        setChitValid(true);
        setErrors(prev => ({ ...prev, chitNumber: null }));
      } else {
        setChitValid(false);
        setErrors(prev => ({ ...prev, chitNumber: 'Invalid chit number. Please verify with admin.' }));
      }
    } catch {
      setChitValid(false);
      setErrors(prev => ({ ...prev, chitNumber: 'Error validating chit number' }));
    } finally {
      setCheckingChit(false);
    }
  };

  const handleChange = async (e) => {
    const { name, value } = e.target;
    setForm(prev => ({ ...prev, [name]: value }));

    if (name === 'chitNumber') {
      if (value.length > 2) {
        await validateChitNumber(value);
      } else {
        setChitValid(null);
        setErrors(prev => ({ ...prev, chitNumber: 'Please enter chit number' }));
      }
    }

    setErrors(prev => ({ ...prev, [name]: null }));
  };

  const validateForm = () => {
    const errs = {};
    if (!form.name.trim()) errs.name = 'Name is required';
    if (!form.email.trim()) errs.email = 'Email is required';
    else if (!/\S+@\S+\.\S+/.test(form.email)) errs.email = 'Invalid email format';
    if (!form.phone.trim()) errs.phone = 'Phone number is required';
    if (!form.chitNumber.trim()) errs.chitNumber = 'Chit Number is required';
    else if (!chitValid) errs.chitNumber = 'Please enter a valid chit number';
    if (!form.password) errs.password = 'Password is required';
    else if (form.password.length < 6) errs.password = 'Password must be at least 6 characters';
    if (form.password !== form.confirmPassword) errs.confirmPassword = 'Passwords do not match';

    setErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validateForm()) return;
    setLoading(true);
    try {
      await authAPI.register({
        name: form.name,
        email: form.email,
        phone: form.phone,
        password: form.password,
        chitNumber: form.chitNumber,
      });
      toast.success('Registration successful! Redirecting to login...');
      setTimeout(() => navigate('/login'), 2000);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Registration failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-md mx-auto mt-12 p-8 border rounded shadow bg-white">
      <h1 className="text-2xl font-bold text-center mb-6">Register</h1>
      <form onSubmit={handleSubmit} className="space-y-4">
        <InputField label="Name" name="name" value={form.name} onChange={handleChange} error={errors.name} required />
        <InputField label="Email" type="email" name="email" value={form.email} onChange={handleChange} error={errors.email} required />
        <InputField label="Phone Number" name="phone" value={form.phone} onChange={handleChange} error={errors.phone} required />

        <div>
          <label className="block font-semibold mb-1" htmlFor="chitNumber">Chit Number <span className="text-red-600">*</span></label>
          <input
            id="chitNumber"
            name="chitNumber"
            type="text"
            value={form.chitNumber}
            onChange={handleChange}
            required
            className={`w-full p-2 border rounded ${errors.chitNumber ? 'border-red-500' : 'border-gray-300'}`}
          />
          {checkingChit && <p className="text-blue-600 text-sm mt-1">Validating chit number...</p>}
          {errors.chitNumber && <p className="text-red-600 text-sm mt-1">{errors.chitNumber}</p>}
          {chitValid && !errors.chitNumber && <p className="text-green-600 text-sm mt-1">Chit number is valid.</p>}
        </div>

        <InputField label="Password" type="password" name="password" value={form.password} onChange={handleChange} error={errors.password} required />
        <InputField label="Confirm Password" type="password" name="confirmPassword" value={form.confirmPassword} onChange={handleChange} error={errors.confirmPassword} required />

        <button disabled={loading || !chitValid} type="submit" className="w-full bg-blue-600 text-white py-2 rounded disabled:opacity-50">
          {loading ? 'Registering...' : 'Register'}
        </button>
      </form>
    </div>
  );
}

function InputField({ label, type = 'text', name, value, onChange, error, required }) {
  return (
    <div>
      <label htmlFor={name} className="block font-semibold mb-1">
        {label} {required && <span className="text-red-600">*</span>}
      </label>
      <input
        id={name}
        type={type}
        name={name}
        value={value}
        onChange={onChange}
        required={required}
        className={`w-full p-2 border rounded ${error ? 'border-red-500' : 'border-gray-300'}`}
      />
      {error && <p className="text-red-600 mt-1 text-sm">{error}</p>}
    </div>
  );
}
