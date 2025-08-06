import React, { useEffect, useState, useRef } from 'react';
import { useParams } from 'react-router-dom';
import io from 'socket.io-client';
import { auctionAPI, bidAPI } from '../services/api';
import toast from 'react-hot-toast';

export default function AuctionDetailPage() {
  const { id: auctionId } = useParams();
  const [auction, setAuction] = useState(null);
  const [bids, setBids] = useState([]);
  const [bidAmount, setBidAmount] = useState('');
  const [loading, setLoading] = useState(true);
  const socketRef = useRef(null);

  useEffect(() => {
    async function loadAuction() {
      setLoading(true);
      try {
        const [auctionResp, bidsResp] = await Promise.all([
          auctionAPI.getById(auctionId),
          bidAPI.getAuctionBids(auctionId),
        ]);
        setAuction(auctionResp.data);
        setBids(bidsResp.data);
      } catch {
        toast.error('Failed to load auction data');
      } finally {
        setLoading(false);
      }
    }
    loadAuction();
  }, [auctionId]);

  useEffect(() => {
    socketRef.current = io(import.meta.env.VITE_WS_URL || '', {
      auth: { token: localStorage.getItem('access_token') },
    });
    socketRef.current.emit('join-auction', { auctionId });

    socketRef.current.on('bid-updated', (bid) => {
      setBids(prev => [bid, ...prev]);
    });

    socketRef.current.on('auction-ended', () => {
      toast('Auction ended');
      setAuction(prev => ({ ...prev, status: 'COMPLETED' }));
    });

    return () => {
      socketRef.current.disconnect();
    };
  }, [auctionId]);

  const placeBid = () => {
    const amount = parseFloat(bidAmount);
    if (!amount || amount <= 0) {
      toast.error('Please enter a valid bid amount');
      return;
    }
    socketRef.current.emit('place-bid', { auctionId, amount });
    setBidAmount('');
  };

  if (loading) return <p>Loading auction details...</p>;

  if (!auction) return <p>Auction not found</p>;

  return (
    <div className="max-w-6xl mx-auto p-6">
      <h1 className="text-3xl mb-4 font-semibold">Auction for {auction.chit.name}</h1>
      <p><strong>Status:</strong> {auction.status}</p>
      <p><strong>Date:</strong> {new Date(auction.auctionDate).toLocaleString()}</p>

      {auction.status === 'RUNNING' && (
        <div className="my-4 flex items-center space-x-4">
          <input
            type="number"
            step="0.01"
            placeholder="Enter bid amount"
            value={bidAmount}
            onChange={(e) => setBidAmount(e.target.value)}
            className="border p-2 rounded w-40"
          />
          <button
            className="bg-green-600 text-white px-4 py-2 rounded hover:bg-green-700"
            onClick={placeBid}
          >
            Place Bid
          </button>
        </div>
      )}

      <h2 className="text-xl mt-6 mb-2">Recent Bids</h2>
      {!bids.length ? (
        <p>No bids yet</p>
      ) : (
        <ul className="border rounded max-h-64 overflow-auto">
          {bids.map(({ id, customer, amount, createdAt }) => (
            <li key={id} className="flex justify-between p-2 border-b border-gray-200">
              <span>{customer.name}</span>
              <span>₹{amount.toFixed(2)}</span>
              <span className="text-gray-500">{new Date(createdAt).toLocaleTimeString()}</span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
