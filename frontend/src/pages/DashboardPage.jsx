import { useQuery } from '@tanstack/react-query'
import { customerAPI } from '../services/api'
import { 
  BanknotesIcon, 
  MegaphoneIcon, 
  CreditCardIcon,
  ExclamationTriangleIcon 
} from '@heroicons/react/24/outline'

export default function DashboardPage() {
  const { data: dashboard, isLoading, error } = useQuery({
    queryKey: ['customer-dashboard'],
    queryFn: () => customerAPI.getDashboard().then(res => res.data.data),
  })

  if (isLoading) {
    return (
      <div className="animate-pulse">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="card">
              <div className="card-body">
                <div className="h-4 bg-gray-200 rounded w-3/4 mb-2"></div>
                <div className="h-8 bg-gray-200 rounded w-1/2"></div>
              </div>
            </div>
          ))}
        </div>
      </div>
    )
  }

  if (error) {
    return (
      <div className="text-center py-12">
        <ExclamationTriangleIcon className="mx-auto h-12 w-12 text-red-400" />
        <h3 className="mt-2 text-sm font-medium text-gray-900">Error loading dashboard</h3>
        <p className="mt-1 text-sm text-gray-500">Please try refreshing the page.</p>
      </div>
    )
  }

  const stats = [
    {
      name: 'Active Chits',
      value: dashboard?.activeSubscriptions?.length || 0,
      icon: BanknotesIcon,
      color: 'text-blue-600',
      bgColor: 'bg-blue-100',
    },
    {
      name: 'Pending EMIs',
      value: dashboard?.pendingEmis?.length || 0,
      icon: CreditCardIcon,
      color: 'text-yellow-600',
      bgColor: 'bg-yellow-100',
    },
    {
      name: 'Active Bids',
      value: dashboard?.activeBids?.length || 0,
      icon: MegaphoneIcon,
      color: 'text-green-600',
      bgColor: 'bg-green-100',
    },
    {
      name: 'Upcoming Auctions',
      value: dashboard?.upcomingAuctions?.length || 0,
      icon: MegaphoneIcon,
      color: 'text-purple-600',
      bgColor: 'bg-purple-100',
    },
  ]

  return (
    <div>
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-gray-900">Dashboard</h1>
        <p className="text-gray-600">Welcome back, {dashboard?.customer?.name}</p>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
        {stats.map((stat) => (
          <div key={stat.name} className="card">
            <div className="card-body">
              <div className="flex items-center">
                <div className={`p-2 ${stat.bgColor} rounded-lg`}>
                  <stat.icon className={`h-6 w-6 ${stat.color}`} />
                </div>
                <div className="ml-4">
                  <p className="text-sm font-medium text-gray-600">{stat.name}</p>
                  <p className="text-2xl font-semibold text-gray-900">{stat.value}</p>
                </div>
              </div>
            </div>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Pending EMIs */}
        <div className="card">
          <div className="card-header">
            <h3 className="text-lg font-medium text-gray-900">Pending EMIs</h3>
          </div>
          <div className="card-body">
            {dashboard?.pendingEmis?.length > 0 ? (
              <div className="space-y-3">
                {dashboard.pendingEmis.slice(0, 5).map((emi) => (
                  <div key={emi.id} className="flex justify-between items-center p-3 bg-gray-50 rounded-lg">
                    <div>
                      <p className="font-medium text-gray-900">{emi.chit.name}</p>
                      <p className="text-sm text-gray-500">
                        Due: {new Date(emi.dueDate).toLocaleDateString()}
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="font-semibold text-gray-900">₹{emi.amount}</p>
                      <span className={`badge ${
                        emi.status === 'OVERDUE' ? 'badge-danger' : 'badge-warning'
                      }`}>
                        {emi.status}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-gray-500 text-center py-4">No pending EMIs</p>
            )}
          </div>
        </div>

        {/* Upcoming Auctions */}
        <div className="card">
          <div className="card-header">
            <h3 className="text-lg font-medium text-gray-900">Upcoming Auctions</h3>
          </div>
          <div className="card-body">
            {dashboard?.upcomingAuctions?.length > 0 ? (
              <div className="space-y-3">
                {dashboard.upcomingAuctions.slice(0, 5).map((auction) => (
                  <div key={auction.id} className="flex justify-between items-center p-3 bg-gray-50 rounded-lg">
                    <div>
                      <p className="font-medium text-gray-900">{auction.chit.name}</p>
                      <p className="text-sm text-gray-500">
                        {new Date(auction.auctionDate).toLocaleDateString()}
                      </p>
                    </div>
                    <span className="badge badge-info">{auction.status}</span>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-gray-500 text-center py-4">No upcoming auctions</p>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}