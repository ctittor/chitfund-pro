import React, { useEffect, useState } from 'react';
import { emiAPI } from '../services/api';
import toast from 'react-hot-toast';

export default function EmiSchedulePage() {
  const [emis, setEmis] = useState([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    fetchEmis();
  }, []);

  async function fetchEmis() {
    setLoading(true);
    try {
      const res = await emiAPI.getCustomerEmis();
      setEmis(res.data);
    } catch {
      toast.error('Failed to load EMI schedule');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="max-w-5xl mx-auto p-6">
      <h1 className="text-3xl mb-4 font-semibold">EMI Schedule</h1>
      {loading ? (
        <p>Loading EMIs...</p>
      ) : emis.length === 0 ? (
        <p>No EMIs found.</p>
      ) : (
        <table className="w-full border-collapse border rounded border-gray-300">
          <thead className="bg-gray-100">
            <tr>
              <th className="p-3 border">Chit Name</th>
              <th className="p-3 border">Amount</th>
              <th className="p-3 border">Due Date</th>
              <th className="p-3 border">Status</th>
            </tr>
          </thead>
          <tbody>
            {emis.map(({ id, chit, amount, dueDate, status }) => (
              <tr key={id} className="hover:bg-gray-50">
                <td className="p-3 border">{chit.name}</td>
                <td className="p-3 border text-right">₹{amount.toFixed(2)}</td>
                <td className="p-3 border text-center">{new Date(dueDate).toLocaleDateString()}</td>
                <td className={`p-3 border text-center font-semibold ${
                  status === 'PAID'
                    ? 'text-green-600'
                    : status === 'MISSED'
                    ? 'text-red-600'
                    : 'text-yellow-700'
                }`}>{status}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
}
