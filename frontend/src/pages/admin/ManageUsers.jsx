import { useState, useEffect } from 'react'
import { Users, Search, UserCheck, UserX, Stethoscope, Filter } from 'lucide-react'
import Layout from '../../components/Layout'
import API from '../../api/client'
import toast from 'react-hot-toast'

const ROLES = ['all', 'patient', 'doctor', 'admin']

export default function ManageUsers() {
  const [users, setUsers]   = useState([])
  const [role, setRole]     = useState('all')
  const [search, setSearch] = useState('')
  const [loading, setLoading] = useState(true)

  const fetchUsers = async () => {
    setLoading(true)
    try {
      const params = {}
      if (role !== 'all') params.role = role
      if (search) params.search = search
      const { data } = await API.get('/admin/users', { params })
      setUsers(data.users)
    } catch {
      toast.error('Failed to load users')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { fetchUsers() }, [role])

  const handleSearch = (e) => {
    e.preventDefault()
    fetchUsers()
  }

  const toggleUser = async (userId, currentStatus) => {
    try {
      await API.put(`/admin/users/${userId}/toggle`)
      toast.success(`User ${currentStatus ? 'deactivated' : 'activated'} successfully`)
      fetchUsers()
    } catch (err) {
      toast.error(err.response?.data?.error || 'Failed to toggle user status')
    }
  }

  const toggleDoctorAvailability = async (userId) => {
    try {
      await API.put(`/admin/doctors/${userId}/availability`)
      toast.success('Doctor availability updated')
      fetchUsers()
    } catch {
      toast.error('Failed to update availability')
    }
  }

  const roleColors = {
    patient: 'bg-blue-100 text-blue-700',
    doctor:  'bg-indigo-100 text-indigo-700',
    admin:   'bg-purple-100 text-purple-700',
  }

  return (
    <Layout title="Manage Users" subtitle="View and control all user accounts">
      <div className="card">
        {/* Filters */}
        <div className="flex flex-col sm:flex-row gap-3 mb-5">
          {/* Role filter */}
          <div className="flex items-center gap-2 flex-wrap">
            <Filter size={15} className="text-slate-400" />
            {ROLES.map((r) => (
              <button
                key={r}
                onClick={() => setRole(r)}
                className={`px-3.5 py-1.5 rounded-full text-xs font-medium capitalize transition-all
                  ${role === r ? 'bg-blue-600 text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'}`}
              >
                {r === 'all' ? `All (${users.length})` : r}
              </button>
            ))}
          </div>

          {/* Search */}
          <form onSubmit={handleSearch} className="flex gap-2 ml-auto">
            <div className="relative">
              <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                placeholder="Search name or email..."
                className="input-field pl-8 w-56 text-xs py-2"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>
            <button type="submit" className="btn-secondary text-xs py-2">Search</button>
          </form>
        </div>

        {loading ? (
          <div className="py-12 text-center text-slate-400">
            <div className="w-8 h-8 border-2 border-blue-400 border-t-transparent rounded-full animate-spin mx-auto mb-3" />
            Loading users...
          </div>
        ) : (
          <div className="overflow-x-auto rounded-xl border border-slate-100">
            <table className="w-full text-sm">
              <thead className="bg-slate-50 border-b border-slate-100">
                <tr>
                  <th className="table-header">User</th>
                  <th className="table-header">Role</th>
                  <th className="table-header">Contact</th>
                  <th className="table-header">Specialization</th>
                  <th className="table-header">Status</th>
                  <th className="table-header">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-50">
                {users.map((u) => (
                  <tr key={u.id} className={`table-row ${!u.is_active ? 'opacity-50' : ''}`}>
                    <td className="table-cell">
                      <div className="flex items-center gap-3">
                        <div className="w-8 h-8 rounded-full bg-slate-100 text-slate-600 flex items-center justify-center font-bold text-xs flex-shrink-0">
                          {u.name.split(' ').map((n) => n[0]).join('').substring(0, 2)}
                        </div>
                        <div>
                          <p className="font-semibold text-slate-800">{u.name}</p>
                          <p className="text-xs text-slate-400">{u.email}</p>
                        </div>
                      </div>
                    </td>
                    <td className="table-cell">
                      <span className={`px-2.5 py-0.5 rounded-full text-xs font-semibold capitalize ${roleColors[u.role] || ''}`}>
                        {u.role}
                      </span>
                    </td>
                    <td className="table-cell text-slate-500">{u.phone || '—'}</td>
                    <td className="table-cell">
                      {u.specialization ? (
                        <span className="flex items-center gap-1 text-slate-600">
                          <Stethoscope size={13} className="text-blue-400" />
                          {u.specialization}
                        </span>
                      ) : '—'}
                    </td>
                    <td className="table-cell">
                      <span className={`px-2.5 py-0.5 rounded-full text-xs font-medium
                        ${u.is_active ? 'bg-emerald-100 text-emerald-700' : 'bg-red-100 text-red-600'}`}>
                        {u.is_active ? 'Active' : 'Inactive'}
                      </span>
                      {u.role === 'doctor' && u.is_active && (
                        <span className={`ml-1.5 px-2 py-0.5 rounded-full text-xs font-medium
                          ${u.is_available ? 'bg-blue-100 text-blue-700' : 'bg-slate-100 text-slate-500'}`}>
                          {u.is_available ? 'Available' : 'Unavailable'}
                        </span>
                      )}
                    </td>
                    <td className="table-cell">
                      <div className="flex gap-1.5">
                        {u.role !== 'admin' && (
                          <button
                            onClick={() => toggleUser(u.id, u.is_active)}
                            className={`p-1.5 rounded-lg transition-colors ${
                              u.is_active
                                ? 'text-red-500 hover:bg-red-50'
                                : 'text-emerald-600 hover:bg-emerald-50'
                            }`}
                            title={u.is_active ? 'Deactivate' : 'Activate'}
                          >
                            {u.is_active ? <UserX size={15} /> : <UserCheck size={15} />}
                          </button>
                        )}
                        {u.role === 'doctor' && u.is_active && (
                          <button
                            onClick={() => toggleDoctorAvailability(u.id)}
                            className="p-1.5 rounded-lg text-blue-500 hover:bg-blue-50 transition-colors"
                            title="Toggle Availability"
                          >
                            <Stethoscope size={15} />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            {!users.length && (
              <div className="py-12 text-center text-slate-400">
                <Users size={36} className="mx-auto mb-3 opacity-30" />
                <p>No users found</p>
              </div>
            )}
          </div>
        )}
      </div>
    </Layout>
  )
}
