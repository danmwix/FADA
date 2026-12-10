import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext'
import { adminAPI } from '../../services/api'
import {
  Users, FileSearch, CreditCard, LogOut, Shield, Loader2, Search
} from 'lucide-react'

export default function AdminDashboard() {
  const { user, logout } = useAuth()
  const navigate = useNavigate()
  const [tab, setTab] = useState('users') // users | audits | payments
  const [users, setUsers] = useState([])
  const [audits, setAudits] = useState([])
  const [payments, setPayments] = useState([])
  const [loading, setLoading] = useState(false)
  const [search, setSearch] = useState('')

  useEffect(() => {
    loadData()
  }, [tab])

  const loadData = async () => {
    setLoading(true)
    try {
      if (tab === 'users') {
        const res = await adminAPI.users(search ? { search } : {})
        setUsers(res.data.results || res.data)
      } else if (tab === 'audits') {
        const res = await adminAPI.auditLogs(search ? { search } : {})
        setAudits(res.data.results || res.data)
      } else {
        const res = await adminAPI.payments()
        setPayments(res.data.results || res.data)
      }
    } catch (e) {
      console.error(e)
    } finally {
      setLoading(false)
    }
  }

  const handleLogout = async () => {
    await logout()
    navigate('/')
  }

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col">
      <header className="bg-[#0a1628] text-white px-6 py-3 flex items-center justify-between shadow-lg">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-full bg-violet-500/20 flex items-center justify-center">
            <Shield className="w-5 h-5 text-violet-400" />
          </div>
          <div>
            <span className="font-bold text-lg">FADA</span>
            <span className="text-slate-400 text-sm ml-2">| Admin Panel</span>
          </div>
        </div>
        <div className="flex items-center gap-4">
          <span className="text-sm text-slate-300">{user?.email}</span>
          <button onClick={handleLogout} className="text-slate-400 hover:text-white transition flex items-center gap-1 text-sm">
            <LogOut className="w-4 h-4" /> Sign Out
          </button>
        </div>
      </header>

      <div className="bg-white border-b border-slate-100 px-6 py-4">
        <h1 className="text-xl font-semibold text-slate-800">
          Welcome, {user?.full_name || user?.first_name || 'Admin'}
        </h1>
        <p className="text-sm text-slate-500">Manage accounts, audits, and payments</p>
      </div>

      <div className="flex-1 flex overflow-hidden">
        <aside className="w-56 bg-white border-r border-slate-100 p-4">
          <nav className="space-y-1">
            <button onClick={() => setTab('users')} className={`sidebar-link w-full ${tab === 'users' ? 'active' : ''}`}>
              <Users className="w-5 h-5" /> Accounts
            </button>
            <button onClick={() => setTab('audits')} className={`sidebar-link w-full ${tab === 'audits' ? 'active' : ''}`}>
              <FileSearch className="w-5 h-5" /> Audit Logs
            </button>
            <button onClick={() => setTab('payments')} className={`sidebar-link w-full ${tab === 'payments' ? 'active' : ''}`}>
              <CreditCard className="w-5 h-5" /> Payments
            </button>
          </nav>
        </aside>

        <main className="flex-1 overflow-y-auto p-6">
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-lg font-semibold text-slate-800 capitalize">
              {tab === 'users' ? 'User Accounts' : tab === 'audits' ? 'Audit Logs' : 'Payments / Bookings'}
            </h2>
            {(tab === 'users' || tab === 'audits') && (
              <div className="relative">
                <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                <input
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && loadData()}
                  placeholder="Search..."
                  className="input-field pl-9 !py-2 text-sm w-56"
                />
              </div>
            )}
          </div>

          {loading ? (
            <div className="flex justify-center py-16">
              <Loader2 className="w-8 h-8 text-sky-500 animate-spin" />
            </div>
          ) : tab === 'users' ? (
            <div className="card overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-slate-100 text-left text-slate-500">
                    <th className="pb-3 font-medium">Name</th>
                    <th className="pb-3 font-medium">Email</th>
                    <th className="pb-3 font-medium">Role</th>
                    <th className="pb-3 font-medium">Verified</th>
                    <th className="pb-3 font-medium">Joined</th>
                  </tr>
                </thead>
                <tbody>
                  {users.map((u) => (
                    <tr key={u.id} className="border-b border-slate-50 hover:bg-slate-50">
                      <td className="py-3 font-medium text-slate-800">{u.full_name || `${u.first_name} ${u.last_name}`}</td>
                      <td className="py-3 text-slate-600">{u.email}</td>
                      <td className="py-3">
                        <span className={`inline-block px-2 py-0.5 rounded-full text-xs font-medium ${
                          u.role === 'admin' ? 'bg-violet-50 text-violet-700' :
                          u.role === 'clinician' ? 'bg-emerald-50 text-emerald-700' :
                          'bg-sky-50 text-sky-700'
                        }`}>
                          {u.role}
                        </span>
                      </td>
                      <td className="py-3">{u.is_verified ? 'Yes' : 'No'}</td>
                      <td className="py-3 text-slate-500">{new Date(u.created_at).toLocaleDateString()}</td>
                    </tr>
                  ))}
                  {users.length === 0 && (
                    <tr><td colSpan={5} className="py-8 text-center text-slate-400">No users found</td></tr>
                  )}
                </tbody>
              </table>
            </div>
          ) : tab === 'audits' ? (
            <div className="card overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-slate-100 text-left text-slate-500">
                    <th className="pb-3 font-medium">User</th>
                    <th className="pb-3 font-medium">Action</th>
                    <th className="pb-3 font-medium">Description</th>
                    <th className="pb-3 font-medium">IP</th>
                    <th className="pb-3 font-medium">Time</th>
                  </tr>
                </thead>
                <tbody>
                  {audits.map((a) => (
                    <tr key={a.id} className="border-b border-slate-50 hover:bg-slate-50">
                      <td className="py-3 text-slate-800">{a.user_name || a.user_email || '—'}</td>
                      <td className="py-3">
                        <span className="bg-slate-100 text-slate-700 px-2 py-0.5 rounded text-xs">{a.action}</span>
                      </td>
                      <td className="py-3 text-slate-600 max-w-xs truncate">{a.description}</td>
                      <td className="py-3 text-slate-500">{a.ip_address || '—'}</td>
                      <td className="py-3 text-slate-500">{new Date(a.created_at).toLocaleString()}</td>
                    </tr>
                  ))}
                  {audits.length === 0 && (
                    <tr><td colSpan={5} className="py-8 text-center text-slate-400">No audit logs</td></tr>
                  )}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="card overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-slate-100 text-left text-slate-500">
                    <th className="pb-3 font-medium">Mother</th>
                    <th className="pb-3 font-medium">Date</th>
                    <th className="pb-3 font-medium">Amount</th>
                    <th className="pb-3 font-medium">Status</th>
                    <th className="pb-3 font-medium">Created</th>
                  </tr>
                </thead>
                <tbody>
                  {payments.map((p) => (
                    <tr key={p.id} className="border-b border-slate-50 hover:bg-slate-50">
                      <td className="py-3 font-medium text-slate-800">{p.mother_name}</td>
                      <td className="py-3 text-slate-600">{p.preferred_date}</td>
                      <td className="py-3 text-slate-600">{p.amount}</td>
                      <td className="py-3">
                        <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${
                          p.status === 'paid' ? 'bg-emerald-50 text-emerald-700' :
                          p.status === 'pending' ? 'bg-amber-50 text-amber-700' :
                          'bg-slate-100 text-slate-600'
                        }`}>
                          {p.status}
                        </span>
                      </td>
                      <td className="py-3 text-slate-500">{new Date(p.created_at).toLocaleDateString()}</td>
                    </tr>
                  ))}
                  {payments.length === 0 && (
                    <tr><td colSpan={5} className="py-8 text-center text-slate-400">No payments yet (feature coming soon)</td></tr>
                  )}
                </tbody>
              </table>
            </div>
          )}
        </main>
      </div>
    </div>
  )
}
