import React, { useEffect, useState } from 'react';
import { adminAPI } from '../services/api';
import toast from 'react-hot-toast';

export default function EmiManagementPage() {
  const [emis, setEmis] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchEmis();
  }, []);

  const fetchEmis = async () => {
    setLoading(true);
    try {
      const res = await adminAPI.getEmis();
      setEmis(res.data);
    } catch {
      toast.error('Failed to load EMI details');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-7xl mx-auto p-6">
      <h1 className="text-3xl mb-6 font-semibold">EMI Management</h1>
      
      {loading ? (
        <p>Loading EMI details...</p>
      ) : emis.length === 0 ? (
        <p>No EMI records found.</p>
      ) : (
        <table className="w-full border border-gray-300 rounded">
          <thead className="bg-gray-100">
            <tr>
              <th className="border p-3">Customer</th>
              <th className="border p-3">Chit</th>
              <th className="border p-3 text-center">Amount</th>
              <th className="border p-3 text-center">Due Date</th>
              <th className="border p-3 text-center">Status</th>
            </tr>
          </thead>
          <tbody>
            {emis.map(({ id, customer, chit, amount, dueDate, status }) => (
              <tr key={id} className="hover:bg-gray-50">
                <td className="border p-3">{customer.name}</td>
                <td className="border p-3">{chit.name}</td>
                <td className="border p-3 text-center">₹{amount.toFixed(2)}</td>
                <td className="border p-3 text-center">{new Date(dueDate).toLocaleDateString()}</td>
                <td className={`border p-3 text-center font-semibold ${
                  status === 'PAID' ? 'text-green-600' :
                  status === 'MISSED' ? 'text-red-600' :
                  'text-yellow-700'
                }`}>{status}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
}
