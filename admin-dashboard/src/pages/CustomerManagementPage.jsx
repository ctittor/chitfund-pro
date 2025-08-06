import React, { useEffect, useState } from 'react';
import { adminAPI } from '../services/api';
import toast from 'react-hot-toast';

export default function CustomerManagementPage() {
  const [customers, setCustomers] = useState([]);
  const [loading, setLoading] = useState(true);

  const [editingCustomer, setEditingCustomer] = useState(null);
  const [form, setForm] = useState({
    name: '',
    email: '',
    phone: '',
    chitNumber: '',
  });
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    loadCustomers();
  }, []);

  const loadCustomers = async () => {
    setLoading(true);
    try {
      const res = await adminAPI.getCustomers();
      setCustomers(res.data);
    } catch {
      toast.error('Failed to load customers');
    } finally {
      setLoading(false);
    }
  };

  const openEdit = (customer) => {
    setEditingCustomer(customer);
    setForm({
      name: customer.name,
      email: customer.email || '',
      phone: customer.phone || '',
      chitNumber: customer.chitNumber || '',
    });
  };

  const openAdd = () => {
    setForm({ name: '', email: '', phone: '', chitNumber: '' });
    setEditingCustomer(null);
  };

  const handleInput = (e) => {
    setForm(prev => ({ ...prev, [e.target.name]: e.target.value }));
  };

  const saveCustomer = async (e) => {
    e.preventDefault();
    if (!form.name.trim() || !form.phone.trim()) {
      toast.error('Name and phone are required');
      return;
    }
    setSaving(true);
    try {
      if (editingCustomer) {
        await adminAPI.updateCustomer(editingCustomer.id, form);
        toast.success('Customer updated');
      } else {
        await adminAPI.addCustomer(form);
        toast.success('Customer added');
      }
      setForm({ name: '', email: '', phone: '', chitNumber: '' });
      setEditingCustomer(null);
      loadCustomers();
    } catch (e) {
      toast.error(e.response?.data?.message || 'Failed to save customer');
    } finally {
      setSaving(false);
    }
  };

  const deleteCustomer = async (id) => {
    if (!window.confirm('Are you sure you want to delete this customer?')) return;
    try {
      await adminAPI.deleteCustomer(id);
      toast.success('Customer deleted');
      setCustomers(prev => prev.filter(c => c.id !== id));
      if (editingCustomer?.id === id) setEditingCustomer(null);
    } catch {
      toast.error('Failed to delete customer');
    }
  };

  return (
    <div className="max-w-7xl mx-auto p-6">
      <h1 className="text-3xl font-semibold mb-6">Manage Customers</h1>

      <button
        onClick={openAdd}
        className="mb-4 bg-green-600 text-white px-4 py-2 rounded hover:bg-green-700"
      >
        Add New Customer
      </button>

      {loading ? (
        <p>Loading customers...</p>
      ) : (
        <table className="w-full border border-gray-300 rounded mb-8">
          <thead className="bg-gray-100">
            <tr>
              <th className="border px-4 py-2 text-left">Name</th>
              <th className="border px-4 py-2 text-left">Email</th>
              <th className="border px-4 py-2 text-left">Phone</th>
              <th className="border px-4 py-2 text-left">Chit Number</th>
              <th className="border px-4 py-2 text-center">Actions</th>
            </tr>
          </thead>
          <tbody>
            {customers.length === 0 ? (
              <tr><td colSpan="5" className="p-4 text-center">No customers found.</td></tr>
            ) : (
              customers.map(({ id, name, email, phone, chitNumber }) => (
                <tr key={id} className="hover:bg-gray-50">
                  <td className="border px-4 py-2">{name}</td>
                  <td className="border px-4 py-2">{email}</td>
                  <td className="border px-4 py-2">{phone}</td>
                  <td className="border px-4 py-2">{chitNumber}</td>
                  <td className="border px-4 py-2 text-center space-x-3">
                    <button onClick={() => openEdit({ id, name, email, phone, chitNumber })} className="text-blue-600 hover:underline">Edit</button>
                    <button onClick={() => deleteCustomer(id)} className="text-red-600 hover:underline">Delete</button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      )}

      {(editingCustomer !== null || form.name || form.phone) && (
        <form onSubmit={saveCustomer} className="max-w-md space-y-4 bg-white p-4 rounded shadow">
          <h2 className="text-xl font-semibold mb-2">{editingCustomer ? 'Edit Customer' : 'Add Customer'}</h2>

          <div>
            <label className="block mb-1 font-semibold">Name</label>
            <input
              type="text"
              name="name"
              value={form.name}
              onChange={handleInput}
              className="w-full border border-gray-300 rounded p-2"
              required
            />
          </div>

          <div>
            <label className="block mb-1 font-semibold">Email</label>
            <input
              type="email"
              name="email"
              value={form.email}
              onChange={handleInput}
              className="w-full border border-gray-300 rounded p-2"
            />
          </div>

          <div>
            <label className="block mb-1 font-semibold">Phone</label>
            <input
              type="text"
              name="phone"
              value={form.phone}
              onChange={handleInput}
              className="w-full border border-gray-300 rounded p-2"
              required
            />
          </div>

          <div>
            <label className="block mb-1 font-semibold">Chit Number</label>
            <input
              type="text"
              name="chitNumber"
              value={form.chitNumber}
              onChange={handleInput}
              className="w-full border border-gray-300 rounded p-2"
            />
          </div>

          <div className="flex space-x-4">
            <button disabled={saving} type="submit" className="bg-blue-600 text-white px-4 py-2 rounded hover:bg-blue-700 disabled:opacity-50">
              {saving ? 'Saving...' : 'Save'}
            </button>
            <button type="button" onClick={openAdd} className="bg-gray-300 px-4 py-2 rounded hover:bg-gray-400">Cancel</button>
          </div>
        </form>
      )}
    </div>
  );
}
