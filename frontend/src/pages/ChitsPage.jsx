import React, { useEffect, useState } from 'react';
import { customerAPI } from '../services/api';

export default function ChitsPage() {
  const [subscriptions, setSubscriptions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    async function fetchSubs() {
      try {
        const res = await customerAPI.getChits();
        setSubscriptions(res.data);
      } catch {
        setError('Failed to load your chit subscriptions.');
      } finally {
        setLoading(false);
      }
    }
    fetchSubs();
  }, []);

  return (
    <div className="max-w-4xl mx-auto p-6 bg-white rounded shadow mt-8">
      <h1 className="text-3xl font-semibold mb-6">My Chit Subscriptions</h1>
      {loading && <p>Loading subscriptions...</p>}
      {error && <p className="text-red-600">{error}</p>}
      {!loading && subscriptions.length === 0 && (
        <p>You currently have no chit subscriptions. Please contact the admin to subscribe.</p>
      )}
      {!loading && subscriptions.length > 0 && (
        <table className="table-auto w-full border border-gray-300 rounded">
          <thead className="bg-gray-100">
            <tr>
              <th className="border p-3 text-left">Chit Name</th>
              <th className="border p-3 text-center">Start Date</th>
              <th className="border p-3 text-center">Status</th>
            </tr>
          </thead>
          <tbody>
            {subscriptions.map(({ id, chit, startDate, status }) => (
              <tr key={id} className="hover:bg-gray-50">
                <td className="border p-3">{chit.name}</td>
                <td className="border p-3 text-center">{new Date(startDate).toLocaleDateString()}</td>
                <td className="border p-3 text-center font-semibold">{status}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
}
