import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import api from '../services/api';
import toast from 'react-hot-toast';
import { format } from 'date-fns';

const TABS = ['Dashboard', 'Users', 'Trips'];

export default function AdminPage() {
  const [activeTab, setActiveTab] = useState('Dashboard');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const queryClient = useQueryClient();

  const { data: stats } = useQuery({
    queryKey: ['admin-stats'],
    queryFn: async () => { const r = await api.get('/admin/stats'); return r.data.data; },
  });

  const { data: usersData, isLoading: usersLoading } = useQuery({
    queryKey: ['admin-users', page, search],
    queryFn: async () => {
      const r = await api.get(`/admin/users?page=${page}&limit=10&search=${search}`);
      return r.data;
    },
    enabled: activeTab === 'Users',
  });

  const { data: tripsData, isLoading: tripsLoading } = useQuery({
    queryKey: ['admin-trips', page],
    queryFn: async () => { const r = await api.get(`/admin/trips?page=${page}&limit=10`); return r.data; },
    enabled: activeTab === 'Trips',
  });

  const banMutation = useMutation({
    mutationFn: (userId) => api.patch(`/admin/users/${userId}/ban`),
    onSuccess: () => { queryClient.invalidateQueries(['admin-users']); toast.success('User banned'); },
    onError: () => toast.error('Failed to ban user'),
  });

  const unbanMutation = useMutation({
    mutationFn: (userId) => api.patch(`/admin/users/${userId}/unban`),
    onSuccess: () => { queryClient.invalidateQueries(['admin-users']); toast.success('User unbanned'); },
    onError: () => toast.error('Failed to unban user'),
  });

  const changeRoleMutation = useMutation({
    mutationFn: ({ userId, role }) => api.patch(`/admin/users/${userId}/role`, { role }),
    onSuccess: () => { queryClient.invalidateQueries(['admin-users']); toast.success('Role updated'); },
    onError: () => toast.error('Failed to update role'),
  });

  return (
    <div className="page-section animate-fade-in">
      <div className="flex items-center gap-3 mb-8">
        <div className="w-12 h-12 rounded-2xl bg-amber-500/20 border border-amber-500/30 flex items-center justify-center">
          <span className="text-2xl">🛡️</span>
        </div>
        <div>
          <h1 className="text-3xl font-display font-bold text-slate-100">Admin Panel</h1>
          <p className="text-slate-400">Manage users, trips, and system health</p>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex gap-2 mb-6 border-b border-slate-700/50">
        {TABS.map((tab) => (
          <button
            key={tab}
            onClick={() => { setActiveTab(tab); setPage(1); }}
            id={`admin-tab-${tab.toLowerCase()}`}
            className={`px-5 py-2.5 text-sm font-medium transition-all duration-200 border-b-2 -mb-px ${
              activeTab === tab
                ? 'border-primary-500 text-primary-400'
                : 'border-transparent text-slate-500 hover:text-slate-300'
            }`}
          >
            {tab}
          </button>
        ))}
      </div>

      {/* Dashboard Tab */}
      {activeTab === 'Dashboard' && (
        <div className="space-y-6 animate-fade-in">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            {[
              { label: 'Total Users', value: stats?.totalUsers ?? '—', icon: '👥', color: 'text-primary-400' },
              { label: 'Total Trips', value: stats?.totalTrips ?? '—', icon: '🗺️', color: 'text-emerald-400' },
              { label: 'Banned Users', value: stats?.bannedUsers ?? '—', icon: '🚫', color: 'text-red-400' },
            ].map((s) => (
              <div key={s.label} className="card p-6">
                <p className="text-3xl mb-2">{s.icon}</p>
                <p className={`text-3xl font-display font-bold ${s.color}`}>{s.value}</p>
                <p className="text-slate-400 mt-1">{s.label}</p>
              </div>
            ))}
          </div>

          <div className="card p-6">
            <h3 className="font-semibold text-slate-200 mb-3">⚡ Quick Actions</h3>
            <div className="flex gap-3 flex-wrap">
              <button onClick={() => setActiveTab('Users')} className="btn-secondary">👥 Manage Users</button>
              <button onClick={() => setActiveTab('Trips')} className="btn-secondary">🗺️ View All Trips</button>
            </div>
          </div>
        </div>
      )}

      {/* Users Tab */}
      {activeTab === 'Users' && (
        <div className="animate-fade-in">
          <div className="relative mb-4">
            <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-500">🔍</span>
            <input className="input pl-10" placeholder="Search users..." value={search}
              onChange={(e) => { setSearch(e.target.value); setPage(1); }} id="admin-user-search" />
          </div>

          {usersLoading ? (
            <div className="flex justify-center py-10">
              <div className="w-8 h-8 border-4 border-primary-500 border-t-transparent rounded-full animate-spin" />
            </div>
          ) : (
            <div className="card overflow-hidden">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-slate-700/50 bg-slate-800/50">
                    {['User', 'Role', 'Joined', 'Status', 'Actions'].map((h) => (
                      <th key={h} className="px-5 py-3 text-left text-xs font-semibold text-slate-400 uppercase tracking-wider">{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {(usersData?.data || []).map((u) => (
                    <tr key={u._id} className="border-b border-slate-700/30 hover:bg-slate-700/20 transition-colors">
                      <td className="px-5 py-3">
                        <div className="flex items-center gap-3">
                          <div className="w-8 h-8 rounded-full bg-primary-600/30 flex items-center justify-center text-sm font-bold text-primary-400">
                            {u.name?.charAt(0).toUpperCase()}
                          </div>
                          <div>
                            <p className="font-medium text-slate-200">{u.name}</p>
                            <p className="text-xs text-slate-500">{u.email}</p>
                          </div>
                        </div>
                      </td>
                      <td className="px-5 py-3">
                        <select
                          className="bg-slate-700 border border-slate-600 rounded-lg text-xs text-slate-300 px-2 py-1"
                          value={u.role}
                          onChange={(e) => changeRoleMutation.mutate({ userId: u._id, role: e.target.value })}
                          id={`role-select-${u._id}`}
                        >
                          <option value="traveler">traveler</option>
                          <option value="admin">admin</option>
                        </select>
                      </td>
                      <td className="px-5 py-3 text-slate-400 text-xs">{format(new Date(u.createdAt), 'MMM d, yyyy')}</td>
                      <td className="px-5 py-3">
                        <span className={u.isBanned ? 'badge-red' : 'badge-green'}>
                          {u.isBanned ? '🚫 Banned' : '✓ Active'}
                        </span>
                      </td>
                      <td className="px-5 py-3">
                        {u.isBanned ? (
                          <button onClick={() => unbanMutation.mutate(u._id)} className="btn-secondary text-xs py-1.5 px-3" id={`unban-${u._id}`}>
                            Unban
                          </button>
                        ) : (
                          <button onClick={() => { if (confirm(`Ban ${u.name}?`)) banMutation.mutate(u._id); }} className="btn-danger text-xs py-1.5 px-3" id={`ban-${u._id}`}>
                            Ban
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {usersData?.pages > 1 && (
                <div className="flex justify-center gap-2 p-4 border-t border-slate-700/50">
                  {[...Array(usersData.pages)].map((_, i) => (
                    <button key={i} onClick={() => setPage(i + 1)} className={`w-8 h-8 rounded-lg text-sm ${page === i + 1 ? 'btn-primary' : 'btn-secondary'}`}>{i + 1}</button>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* Trips Tab */}
      {activeTab === 'Trips' && (
        <div className="animate-fade-in">
          {tripsLoading ? (
            <div className="flex justify-center py-10">
              <div className="w-8 h-8 border-4 border-primary-500 border-t-transparent rounded-full animate-spin" />
            </div>
          ) : (
            <div className="card overflow-hidden">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-slate-700/50 bg-slate-800/50">
                    {['Trip', 'Owner', 'Budget', 'Duration', 'Visibility'].map((h) => (
                      <th key={h} className="px-5 py-3 text-left text-xs font-semibold text-slate-400 uppercase tracking-wider">{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {(tripsData?.data || []).map((trip) => (
                    <tr key={trip._id} className="border-b border-slate-700/30 hover:bg-slate-700/20 transition-colors">
                      <td className="px-5 py-3">
                        <p className="font-medium text-slate-200">{trip.title}</p>
                        <p className="text-xs text-slate-500">{format(new Date(trip.startDate), 'MMM d')} — {format(new Date(trip.endDate), 'MMM d, yyyy')}</p>
                      </td>
                      <td className="px-5 py-3">
                        <p className="text-slate-300">{trip.userId?.name}</p>
                        <p className="text-xs text-slate-500">{trip.userId?.email}</p>
                      </td>
                      <td className="px-5 py-3 text-emerald-400 font-medium">${trip.totalBudget?.toFixed(0)}</td>
                      <td className="px-5 py-3 text-slate-400">{trip.days?.length} days</td>
                      <td className="px-5 py-3">
                        <span className={trip.isPublic ? 'badge-green' : 'badge-primary'}>
                          {trip.isPublic ? '🌐 Public' : '🔒 Private'}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {tripsData?.pages > 1 && (
                <div className="flex justify-center gap-2 p-4 border-t border-slate-700/50">
                  {[...Array(tripsData.pages)].map((_, i) => (
                    <button key={i} onClick={() => setPage(i + 1)} className={`w-8 h-8 rounded-lg text-sm ${page === i + 1 ? 'btn-primary' : 'btn-secondary'}`}>{i + 1}</button>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
