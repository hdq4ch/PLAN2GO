import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { format } from 'date-fns';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import toast from 'react-hot-toast';

const fetchTrips = async ({ page = 1, search = '' }) => {
  const { data } = await api.get(`/trips?page=${page}&limit=9&search=${search}`);
  return data;
};

const TRANSPORT_ICONS = { walking: '🚶', driving: '🚗', cycling: '🚴', transit: '🚌', flight: '✈️', boat: '⛵' };

export default function DashboardPage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [showModal, setShowModal] = useState(false);
  const { register, handleSubmit, reset, formState: { errors } } = useForm();

  const { data, isLoading } = useQuery({
    queryKey: ['trips', page, search],
    queryFn: () => fetchTrips({ page, search }),
    keepPreviousData: true,
  });

  const createMutation = useMutation({
    mutationFn: (tripData) => api.post('/trips', tripData),
    onSuccess: (res) => {
      queryClient.invalidateQueries(['trips']);
      toast.success('Trip created! 🎉');
      reset();
      setShowModal(false);
      navigate(`/trips/${res.data.data._id}`);
    },
    onError: (err) => toast.error(err.response?.data?.message || 'Failed to create trip'),
  });

  const deleteMutation = useMutation({
    mutationFn: (id) => api.delete(`/trips/${id}`),
    onSuccess: () => { queryClient.invalidateQueries(['trips']); toast.success('Trip deleted'); },
    onError: () => toast.error('Failed to delete trip'),
  });

  const onCreateSubmit = (data) => {
    createMutation.mutate({
      ...data,
      totalBudget: parseFloat(data.totalBudget) || 0,
    });
  };

  const trips = data?.trips || [];

  return (
    <main className="page-section animate-fade-in">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 mb-8">
        <div>
          <h1 className="text-3xl font-display font-bold text-slate-100">
            Hello, <span className="text-gradient">{user?.name?.split(' ')[0]}</span> 👋
          </h1>
          <p className="text-slate-400 mt-1">Plan your next adventure</p>
        </div>
        <button onClick={() => setShowModal(true)} className="btn-primary" id="create-trip-btn">
          ✈️ New Trip
        </button>
      </div>

      {/* Stats row */}
      <div className="grid grid-cols-2 sm:grid-cols-3 gap-4 mb-8">
        {[
          { label: 'Total Trips', value: data?.total ?? 0, icon: '🗺️', color: 'text-primary-400' },
          { label: 'This Month', value: trips.filter(t => new Date(t.createdAt) > new Date(Date.now() - 30 * 86400000)).length, icon: '📅', color: 'text-emerald-400' },
          { label: 'Public Trips', value: trips.filter(t => t.isPublic).length, icon: '🌐', color: 'text-violet-400' },
        ].map((stat) => (
          <div key={stat.label} className="card p-5">
            <p className="text-2xl mb-1">{stat.icon}</p>
            <p className={`text-2xl font-display font-bold ${stat.color}`}>{stat.value}</p>
            <p className="text-sm text-slate-400">{stat.label}</p>
          </div>
        ))}
      </div>

      {/* Search */}
      <div className="relative mb-6">
        <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-500">🔍</span>
        <input
          id="trip-search"
          type="text"
          className="input pl-10"
          placeholder="Search trips..."
          value={search}
          onChange={(e) => { setSearch(e.target.value); setPage(1); }}
        />
      </div>

      {/* Trip Grid */}
      {isLoading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {[...Array(6)].map((_, i) => (
            <div key={i} className="card p-6 animate-pulse">
              <div className="h-4 bg-slate-700 rounded mb-3 w-3/4" />
              <div className="h-3 bg-slate-700 rounded mb-2 w-1/2" />
              <div className="h-3 bg-slate-700 rounded w-2/3" />
            </div>
          ))}
        </div>
      ) : trips.length === 0 ? (
        <div className="text-center py-20 glass">
          <p className="text-6xl mb-4">🗺️</p>
          <h3 className="text-xl font-semibold text-slate-300 mb-2">No trips yet</h3>
          <p className="text-slate-500 mb-6">Create your first adventure and start planning!</p>
          <button onClick={() => setShowModal(true)} className="btn-primary" id="empty-create-btn">
            Plan Your First Trip
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {trips.map((trip) => (
            <div key={trip._id} className="card-hover p-6 flex flex-col gap-3 animate-fade-in">
              <div className="flex items-start justify-between">
                <div className="flex-1 min-w-0">
                  <h3 className="font-display font-semibold text-lg text-slate-100 truncate">{trip.title}</h3>
                  <p className="text-sm text-slate-500 mt-0.5">
                    {format(new Date(trip.startDate), 'MMM d')} — {format(new Date(trip.endDate), 'MMM d, yyyy')}
                  </p>
                </div>
                {trip.isPublic && <span className="badge-green ml-2 shrink-0">Public</span>}
              </div>

              {trip.destinations?.length > 0 && (
                <div className="flex flex-wrap gap-1.5">
                  {trip.destinations.slice(0, 3).map((d) => (
                    <span key={d} className="badge-primary text-xs">📍 {d}</span>
                  ))}
                </div>
              )}

              <div className="flex items-center justify-between pt-2 border-t border-slate-700/50">
                <div>
                  <p className="text-xs text-slate-500">Budget</p>
                  <p className="font-semibold text-emerald-400">
                    ${trip.totalBudget?.toFixed(0) || '0'} {trip.currency}
                  </p>
                </div>
                <p className="text-sm text-slate-500">{trip.durationDays || trip.days?.length} days</p>
              </div>

              <div className="flex gap-2 mt-1">
                <Link to={`/trips/${trip._id}`} className="btn-primary flex-1 text-center text-sm py-2" id={`view-trip-${trip._id}`}>
                  Open →
                </Link>
                <Link to={`/trips/${trip._id}/budget`} className="btn-secondary text-sm py-2 px-3" id={`budget-trip-${trip._id}`}>
                  💰
                </Link>
                <button
                  onClick={() => { if (confirm('Delete this trip?')) deleteMutation.mutate(trip._id); }}
                  className="btn-danger text-sm py-2 px-3"
                  id={`delete-trip-${trip._id}`}
                >
                  🗑️
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Pagination */}
      {data?.pages > 1 && (
        <div className="flex justify-center gap-2 mt-8">
          {[...Array(data.pages)].map((_, i) => (
            <button
              key={i}
              onClick={() => setPage(i + 1)}
              className={`w-9 h-9 rounded-lg text-sm font-medium transition-all ${page === i + 1 ? 'btn-primary' : 'btn-secondary'}`}
            >
              {i + 1}
            </button>
          ))}
        </div>
      )}

      {/* Create Trip Modal */}
      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-fade-in">
          <div className="card p-8 w-full max-w-lg animate-slide-up">
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-xl font-display font-bold text-slate-100">✈️ Plan New Trip</h2>
              <button onClick={() => { setShowModal(false); reset(); }} className="btn-ghost p-2">✕</button>
            </div>

            <form onSubmit={handleSubmit(onCreateSubmit)} className="space-y-4" id="create-trip-form">
              <div>
                <label className="label">Trip Title *</label>
                <input
                  className={`input ${errors.title ? 'border-red-500' : ''}`}
                  placeholder="Summer Europe Adventure"
                  {...register('title', { required: 'Title required' })}
                />
                {errors.title && <p className="mt-1 text-xs text-red-400">{errors.title.message}</p>}
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="label">Start Date *</label>
                  <input type="date" className="input" {...register('startDate', { required: true })} />
                </div>
                <div>
                  <label className="label">End Date *</label>
                  <input type="date" className="input" {...register('endDate', { required: true })} />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="label">Total Budget ($)</label>
                  <input type="number" min="0" className="input" placeholder="2000" {...register('totalBudget')} />
                </div>
                <div>
                  <label className="label">Currency</label>
                  <select className="input" {...register('currency')}>
                    {['USD', 'EUR', 'GBP', 'INR', 'JPY', 'CAD', 'AUD'].map((c) => (
                      <option key={c} value={c}>{c}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="label">Description</label>
                <textarea className="input resize-none" rows={3} placeholder="Trip overview..." {...register('description')} />
              </div>

              <div className="flex gap-3 pt-2">
                <button type="button" onClick={() => { setShowModal(false); reset(); }} className="btn-secondary flex-1">Cancel</button>
                <button type="submit" className="btn-primary flex-1" disabled={createMutation.isPending} id="create-trip-submit">
                  {createMutation.isPending ? 'Creating...' : '🚀 Create Trip'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </main>
  );
}
