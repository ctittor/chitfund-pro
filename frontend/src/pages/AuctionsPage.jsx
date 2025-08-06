import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { Link } from 'react-router-dom'
import { auctionAPI } from '../services/api'
import { MegaphoneIcon, CalendarIcon, CurrencyRupeeIcon } from '@heroicons/react/24/outline'

export default function AuctionsPage() {
  const [filter, setFilter] = useState('all')
  
  const { data: auctions, isLoading, error } = useQuery({
    queryKey: ['customer-auctions'],
    queryFn: () => auctionAPI.getCustomerAuctions().then(res => res.data.data),
    refetchInterval: 30000, // Refresh every 30 seconds
  })

  const filteredAuctions = auctions?.filter(auction => {
    if (filter === 'all') return true
    return auction.status === filter.toUpperCase()
  }) || []

  const getStatusBadge = (status) => {
    const badges = {
      SCHEDULED: 'badge-info',
      RUNNING: 'badge-success',
      COMPLETED: 'badge-warning',
      CANCELLED: 'badge-danger',
    }
    return badges[status] || 'badge-info'
  }

  if (isLoading) {
    return (
      <div className="animate-pulse">
        <div className="h-8 bg-gray-200 rounded w-1/4 mb-6"></div>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {[1, 2, 3, 4, 5, 6].map((i) => (
            <div key={i} className="card">
              <div className="card-body">
                <div className="h-4 bg-gray-200 rounded w-3/4 mb-2"></div>
                <div className="h-4 bg-gray-200 rounded w-1/2 mb-4"></div>
                <div className="h-8 bg-gray-200 rounded w-full"></div>
              </div>
            </div>
          ))}
        </div>
      </div>
    )
  }

  return (
    <div>
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-2xl font-bold text-gray-900">Auctions</h1>
        
        {/* Filter buttons */}
        <div className="flex space-x-2">
          {['all', 'scheduled', 'running', 'completed'].map((filterOption) => (
            <button
              key={filterOption}
              onClick={() => setFilter(filterOption)}
              className={`px-3 py-2 text-sm rounded-md capitalize ${
                filter === filterOption
                  ? 'bg-primary-100 text-primary-700'
                  : 'text-gray-500 hover:text-gray-700'
              }`}
            >
              {filterOption}
            </button>
          ))}
        </div>
      </div>

      {filteredAuctions.length === 0 ? (
        <div className="text-center py-12">
          <MegaphoneIcon className="mx-auto h-12 w-12 text-gray-400" />
          <h3 className="mt-2 text-sm font-medium text-gray-900">No auctions found</h3>
          <p className="mt-1 text-sm text-gray-500">
            {filter === 'all' 
              ? "You don't have any auctions yet." 
              : `No ${filter} auctions found.`
            }
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredAuctions.map((auction) => (
            <div key={auction.id} className="card hover:shadow-lg transition-shadow">
              <div className="card-body">
                <div className="flex justify-between items-start mb-4">
                  <h3 className="text-lg font-semibold text-gray-900">
                    {auction.chit.name}
                  </h3>
                  <span className={`badge ${getStatusBadge(auction.status)}`}>
                    {auction.status}
                  </span>
                </div>

                <div className="space-y-2 mb-4">
                  <div className="flex items-center text-sm text-gray-600">
                    <CalendarIcon className="h-4 w-4 mr-2" />
                    {new Date(auction.auctionDate).toLocaleDateString()} at{' '}
                    {new Date(auction.startTime).toLocaleTimeString()}
                  </div>
                  
                  {auction.bids.length > 0 && (
                    <div className="flex items-center text-sm text-gray-600">
                      <CurrencyRupeeIcon className="h-4 w-4 mr-2" />
                      Your highest bid: ₹{Math.max(...auction.bids.map(bid => bid.amount))}
                    </div>
                  )}
                </div>

                <div className="flex justify-between items-center">
                  <div className="text-sm text-gray-500">
                    {auction._count.bids} total bids
                  </div>
                  
                  <Link
                    to={`/auctions/${auction.id}`}
                    className={`btn text-sm ${
                      auction.status === 'RUNNING' 
                        ? 'btn-primary' 
                        : 'btn-secondary'
                    }`}
                  >
                    {auction.status === 'RUNNING' ? 'Join Auction' : 'View Details'}
                  </Link>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}