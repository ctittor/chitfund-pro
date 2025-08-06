import React, { useEffect, useState } from 'react';
import { bidAPI } from '../services/api';

export default function BidHistoryPage() {
  const [bidHistory, setBidHistory] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function fetchBidHistory() {
      try {
        const res = await bidAPI.getCustomerBids();
        setBidHistory(res.data);
      } catch {
        // Optional: toast error
      } finally {
        setLoading(false);
      }
    }
    fetchBidHistory();
  }, []);

  return (
    <div className="max-w-5xl mx-auto p-6">
      <h1 className="text-3xl font-semibold mb-6">My Bid History</h1>
      {loading ? <p>Loading bid history...</p> : (
        bidHistory.length === 0 ? <p>No bids found.</p> : (
          <table className="w-full border-collapse border rounded border-gray-300">
            <thead className="bg-gray-100">
              <tr>
                <th className="p-3 border border-gray-300">Auction Date</th>
                <th className="p-3 border border-gray-300">Chit</th>
                <th className="p-3 border border-gray-300 text-right">Bid Amount</th>
                <th className="p-3 border border-gray-300 text-center">Status</th>
              </tr>
            </thead>
            <tbody>
              {bidHistory.map(({ id, auctionDate, chit, amount, status }) => (
                <tr key={id} className="hover:bg-gray-50">
                  <td className="p-3 border border-gray-300">{new Date(auctionDate).toLocaleDateString()}</td>
                  <td className="p-3 border border-gray-300">{chit.name}</td>
                  <td className="p-3 border border-gray-300 text-right">₹{amount.toFixed(2)}</td>
                  <td className={`p-3 border border-gray-300 text-center font-semibold ${status === 'WON' ? 'text-green-600' : 'text-gray-600'}`}>
                    {status}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )
      )}
    </div>
  );
}
