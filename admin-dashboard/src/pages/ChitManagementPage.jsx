import React, { useEffect, useState } from 'react';
import { adminAPI } from '../services/api';
import toast from 'react-hot-toast';

export default function ChitManagementPage() {
  const [chits, setChits] = useState([]);
  const [loading, setLoading] = useState(true);
  const [form, setForm] = useState({
    name: '',
    totalAmount: '',
    duration: '',
    installment: '',
  });
  const [editingChit, setEditingChit] = useState(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    loadChits();
  }, []);

  const loadChits = async () => {
    setLoading(true);
    try {
      const res = await adminAPI.getChits();
      setChits(res.data);
    } catch {
      toast.error('Failed to load chits');
    } finally {
      setLoading(false);
    }
  };

  const openEdit = (chit) => {
    setEditingChit(chit);
    setForm({
      name: chit.name,
      totalAmount: chit.totalAmount,
      duration: chit.duration,
      installment: chit.installment,
    });
  };

  const openAdd = () => {
    setEditingChit(null);
    setForm({ name: '', totalAmount: '', duration: '', installment: '' });
  };

  const handleInput = (e) => {
    const { name, value } = e.target;
    setForm(prev => ({ ...prev, [name]: value }));
  };

  const saveChit = async (e) => {
    e.preventDefault();
    if (!form.name.trim() || !form.totalAmount || !form.duration || !form.installment) {
      toast.error('All fields are required');
      return;
    }
    setSaving(true);
    try {
      if (editingChit) {
        await adminAPI.updateChit(editingChit.id, {
          name: form.name,
          totalAmount: parseFloat(form.totalAmount),
          duration: parseInt(form.duration, 10),
          installment: parseFloat(form.installment),
        });
        toast.success('Chit updated successfully');
      } else {
        await adminAPI.addChit({
          name: form.name,
          totalAmount: parseFloat(form.totalAmount),
          duration: parseInt(form.duration, 10),
          installment: parseFloat(form.installment),
        });
        toast.success('Chit added successfully');
      }
      openAdd();
      loadChits();
    } catch (e) {
      toast.error(e.response?.data?.message || 'Failed to save chit');
    } finally {
      setSaving(false);
    }
  };

  const deleteChit = async (id) => {
    if (!window.confirm('Are you sure you want to delete this chit?')) return;
    try {
      await adminAPI.deleteChit(id);
      toast.success('Chit deleted');
      setChits(prev => prev.filter(c => c.id !== id));
      if (editingChit?.id === id) openAdd();
    } catch {
      toast.error('Failed to delete chit');
    }
  };

  return (
    <div className="max-w-7xl mx-auto p-6">
      <h1 className="text-3xl font-semibold mb-6">Chit Schemes</h1>

      <button onClick={openAdd} className="mb-4 bg-green-600 text-white px-4 py-2 rounded hover:bg-green-700">
        Add New Chit
      </button>

      {loading ? (
        <p>Loading chit schemes...</p>
      ) : (
        <table className="w-full border border-gray-300 rounded mb-8">
          <thead className="bg-gray-100">
            <tr>
              <th className="border p-3 text-left">Name</th>
              <th className="border p-3 text-center">Total Amount</th>
              <th className="border p-3 text-center">Duration (months)</th>
              <th className="border p-3 text-center">Installment</th>
              <th className="border p-3 text-center">Actions</th>
            </tr>
          </thead>
          <tbody>
            {chits.length === 0 ? (
              <tr><td colSpan={5} className="text-center p-4">No chit schemes found.</td></tr>
            ) : (
              chits.map(({ id, name, totalAmount, duration, installment }) => (
                <tr key={id} className="hover:bg-gray-50">
                  <td className="border p-3">{name}</td>
                  <td className="border p-3 text-center">₹{totalAmount.toFixed(2)}</td>
                  <td className="border p-3 text-center">{duration}</td>
                  <td className="border p-3 text-center">₹{installment.toFixed(2)}</td>
                  <td className="border p-3 text-center space-x-3">
                    <button onClick={() => openEdit({ id, name, totalAmount, duration, installment })} className="text-blue-600 hover:underline">Edit</button>
                    <button onClick={() => deleteChit(id)} className="text-red-600 hover:underline">Delete</button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      )}

      {(editingChit !== null || form.name) && (
        <form onSubmit={saveChit} className="max-w-md space-y-4 bg-white p-6 rounded shadow">
          <h2 className="text-xl font-semibold">{editingChit ? 'Edit Chit Scheme' : 'Add New Chit Scheme'}</h2>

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
            <label className="block mb-1 font-semibold">Total Amount</label>
            <input
              type="number"
              step="0.01"
              name="totalAmount"
              value={form.totalAmount}
              onChange={handleInput}
              className="w-full border border-gray-300 rounded p-2"
              required
            />
          </div>

          <div>
            <label className="block mb-1 font-semibold">Duration (Months)</label>
            <input
              type="number"
              name="duration"
              value={form.duration}
              onChange={handleInput}
              className="w-full border border-gray-300 rounded p-2"
              required
            />
          </div>

          <div>
            <label className="block mb-1 font-semibold">Installment Amount</label>
            <input
              type="number"
              step="0.01"
              name="installment"
              value={form.installment}
              onChange={handleInput}
              className="w-full border border-gray-300 rounded p-2"
              required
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
