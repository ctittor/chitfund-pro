import { NavLink } from 'react-router-dom'
import {
  HomeIcon,
  BanknotesIcon,
  MegaphoneIcon,
  CreditCardIcon,
  UserIcon,
} from '@heroicons/react/24/outline'

const navigation = [
  { name: 'Dashboard', href: '/dashboard', icon: HomeIcon },
  { name: 'My Chits', href: '/chits', icon: BanknotesIcon },
  { name: 'Auctions', href: '/auctions', icon: MegaphoneIcon },
  { name: 'EMIs', href: '/emis', icon: CreditCardIcon },
  { name: 'Profile', href: '/profile', icon: UserIcon },
]

export default function Sidebar() {
  return (
    <div className="bg-white w-64 min-h-screen shadow-sm border-r border-gray-200">
      <nav className="mt-8 px-4">
        <ul className="space-y-2">
          {navigation.map((item) => (
            <li key={item.name}>
              <NavLink
                to={item.href}
                className={({ isActive }) =>
                  `flex items-center px-4 py-2 text-sm font-medium rounded-md transition-colors ${
                    isActive
                      ? 'bg-primary-100 text-primary-700'
                      : 'text-gray-600 hover:bg-gray-50 hover:text-gray-900'
                  }`
                }
              >
                <item.icon className="mr-3 h-5 w-5" />
                {item.name}
              </NavLink>
            </li>
          ))}
        </ul>
      </nav>
    </div>
  )
}