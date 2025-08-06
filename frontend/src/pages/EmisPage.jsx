import React, { useEffect, useState } from 'react';
import { emiAPI } from '../services/api';
import toast from 'react-hot-toast';

export default function EmisPage() {
  const [emis, setEmis] = useState([]);
  const [loading, setLoading] = useState(false);
  const [payingId, setPayingId] = useState(null);

  useEffect(() => {
    fetchEmis();
  }, []);

  const fetchEmis = async () => {
    setLoading(true);
    try {
      const res = await emiAPI.getCustomerEmis();
      setEmis(res.data);
    } catch {
      toast.error('Failed to load EMIs');
    } finally {
      setLoading(false);
    }
  };

  const payEmi = async (emiId) => {
    setPayingId(emiId);
    try {
      // Dummy API call — replace when actual payment API available
      await emiAPI.payEmi(emiId);
      toast.success('EMI paid successfully');
      setEmis(prev =>
        prev.map(e => (e.id === emiId ? { ...e, status: 'PAID' } : e))
      );
    } catch {
      toast.error('Payment failed');
    } finally {
      setPayingId(null);
    }
  };

  return (
    <div className="max-w-5xl mx-auto p-6">
      <h1 className="text-3xl font-semibold mb-6">EMI Payments</h1>
      {loading ? (
        <p>Loading EMIs...</p>
      ) : emis.length === 0 ? (
        <p>No EMI payments scheduled.</p>
      ) : (
        <table className="table-auto w-full border border-gray-300 rounded">
          <thead className="bg-gray-100">
            <tr>
              <th className="border p-3">Chit Name</th>
              <th className="border p-3 text-center">Amount</th>
              <th className="border p-3 text-center">Due Date</th>
              <th className="border p-3 text-center">Status</th>
              <th className="border p-3 text-center">Action</th>
            </tr>
          </thead>
          <tbody>
            {emis.map(({ id, chit, amount, dueDate, status }) => (
              <tr key={id} className="hover:bg-gray-50">
                <td className="border p-3">{chit.name}</td>
                <td className="border p-3 text-center">₹{amount.toFixed(2)}</td>
                <td className="border p-3 text-center">{new Date(dueDate).toLocaleDateString()}</td>
                <td className={`border p-3 text-center font-semibold ${
                  status === 'PAID' ? 'text-green-600' : status === 'MISSED' ? 'text-red-600' : 'text-yellow-700'}`}>
                  {status}
                </td>
                <td className="border p-3 text-center">
                  {status === 'PENDING' ? (
                    <button
                      disabled={payingId === id}
                      onClick={() => payEmi(id)}
                      className="px-4 py-1 bg-blue-600 text-white rounded hover:bg-blue-700 disabled:opacity-50"
                    >
                      {payingId === id ? 'Processing...' : 'Pay Now'}
                    </button>
                  ) : '-'}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
}
