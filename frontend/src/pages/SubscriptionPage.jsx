import React, { useEffect, useState } from 'react';
import { customerAPI } from '../services/api';

export default function SubscriptionPage() {
  const [subscriptions, setSubscriptions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    async function fetchSubscriptions() {
      try {
        const res = await customerAPI.getChits();
        setSubscriptions(res.data);
      } catch {
        setError('Failed to load subscriptions.');
      } finally {
        setLoading(false);
      }
    }
    fetchSubscriptions();
  }, []);

  return (
    <div className="max-w-4xl mx-auto p-6">
      <h1 className="text-3xl font-semibold mb-6">My Subscriptions</h1>
      {loading && <p>Loading subscriptions...</p>}
      {error && <p className="text-red-600">{error}</p>}
      {!loading && subscriptions.length === 0 && (
        <p>You do not have any active chit subscriptions.</p>
      )}
      {!loading && subscriptions.length > 0 && (
        <table className="table-auto w-full border border-gray-300 rounded">
          <thead className="bg-gray-100">
            <tr>
              <th className="border p-3">Chit Name</th>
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
