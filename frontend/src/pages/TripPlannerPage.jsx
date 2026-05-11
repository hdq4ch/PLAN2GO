import { useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { MapContainer, TileLayer, Marker, Popup, Polyline } from 'react-leaflet';
import { format } from 'date-fns';
import api from '../services/api';
import toast from 'react-hot-toast';

const TRANSPORT_ICONS = { walking: '🚶', driving: '🚗', cycling: '🚴', transit: '🚌', flight: '✈️', boat: '⛵' };
const WEATHER_ICON_URL = (icon) => `https://openweathermap.org/img/wn/${icon}@2x.png`;

export default function TripPlannerPage() {
  const { id } = useParams();
  const queryClient = useQueryClient();
  const [activeDay, setActiveDay] = useState(0);
  const [showAddStop, setShowAddStop] = useState(false);
  const [stopForm, setStopForm] = useState({ name: '', location: '', transportMode: 'driving', durationHours: 1, notes: '' });
  const [sharing, setSharing] = useState(false);
  const [shareUrl, setShareUrl] = useState('');

  const { data, isLoading, error } = useQuery({
    queryKey: ['trip', id],
    queryFn: async () => { const r = await api.get(`/trips/${id}`); return r.data.data; },
  });

  const { data: weatherData } = useQuery({
    queryKey: ['weather', id],
    queryFn: async () => { const r = await api.get(`/trips/${id}/weather`); return r.data; },
    enabled: !!data,
  });

  const addStopMutation = useMutation({
    mutationFn: (stop) => api.post(`/trips/${id}/days/${activeDay}/stops`, stop),
    onSuccess: () => {
      queryClient.invalidateQueries(['trip', id]);
      toast.success('Stop added!');
      setShowAddStop(false);
      setStopForm({ name: '', location: '', transportMode: 'driving', durationHours: 1, notes: '' });
    },
    onError: (err) => toast.error(err.response?.data?.message || 'Failed to add stop'),
  });

  const removeStopMutation = useMutation({
    mutationFn: ({ dayIndex, stopId }) => api.delete(`/trips/${id}/days/${dayIndex}/stops/${stopId}`),
    onSuccess: () => { queryClient.invalidateQueries(['trip', id]); toast.success('Stop removed'); },
  });

  const handleShare = async () => {
    setSharing(true);
    try {
      const { data: res } = await api.post(`/trips/${id}/share`);
      setShareUrl(res.shareUrl);
      await navigator.clipboard.writeText(res.shareUrl);
      toast.success('Share link copied to clipboard!');
    } catch { toast.error('Failed to generate share link'); }
    finally { setSharing(false); }
  };

  const handleExport = async () => {
    try {
      const res = await api.get(`/trips/${id}/export`, { responseType: 'blob' });
      const url = URL.createObjectURL(new Blob([res.data], { type: 'application/pdf' }));
      const a = document.createElement('a'); a.href = url;
      a.download = `${data?.title || 'trip'}_itinerary.pdf`; a.click();
      URL.revokeObjectURL(url);
      toast.success('PDF downloaded!');
    } catch { toast.error('Failed to export PDF'); }
  };

  if (isLoading) return (
    <div className="min-h-screen flex items-center justify-center">
      <div className="w-8 h-8 border-4 border-primary-500 border-t-transparent rounded-full animate-spin" />
    </div>
  );

  if (error) return (
    <div className="page-section text-center py-20">
      <p className="text-red-400">Failed to load trip. <Link to="/dashboard" className="text-primary-400">Go back</Link></p>
    </div>
  );

  const trip = data;
  const currentDay = trip?.days?.[activeDay];
  const allStopsWithCoords = (trip?.days || []).flatMap(d => d.stops || []).filter(s => s.lat && s.lng);
  const mapCenter = allStopsWithCoords[0] ? [allStopsWithCoords[0].lat, allStopsWithCoords[0].lng] : [48.8566, 2.3522];

  return (
    <div className="page-section animate-fade-in">
      {/* Trip Header */}
      <div className="flex flex-col lg:flex-row items-start lg:items-center justify-between gap-4 mb-8">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <Link to="/dashboard" className="text-slate-500 hover:text-slate-300 text-sm">← Trips</Link>
            <span className="text-slate-700">/</span>
            <span className="text-sm text-slate-400">{trip.title}</span>
          </div>
          <h1 className="text-3xl font-display font-bold text-slate-100">{trip.title}</h1>
          <p className="text-slate-400 mt-1">
            {format(new Date(trip.startDate), 'MMM d')} — {format(new Date(trip.endDate), 'MMM d, yyyy')} · {trip.days?.length} days
          </p>
        </div>
        <div className="flex gap-2 flex-wrap">
          <Link to={`/trips/${id}/budget`} className="btn-secondary" id="open-budget-btn">💰 Budget</Link>
          <button onClick={handleShare} className="btn-secondary" disabled={sharing} id="share-trip-btn">
            🔗 {sharing ? 'Sharing...' : 'Share'}
          </button>
          <button onClick={handleExport} className="btn-secondary" id="export-pdf-btn">📄 Export PDF</button>
        </div>
      </div>

      {shareUrl && (
        <div className="card p-4 mb-6 border-primary-500/30 flex items-center gap-3">
          <span className="text-green-400">✓</span>
          <code className="text-sm text-primary-300 truncate flex-1">{shareUrl}</code>
          <button onClick={() => navigator.clipboard.writeText(shareUrl)} className="btn-ghost text-xs">Copy</button>
        </div>
      )}

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        {/* Day Selector + Stops */}
        <div className="xl:col-span-2 space-y-4">
          {/* Day tabs */}
          <div className="flex gap-2 overflow-x-auto scrollbar-hide pb-2">
            {(trip.days || []).map((day, i) => (
              <button
                key={i}
                onClick={() => setActiveDay(i)}
                id={`day-tab-${i}`}
                className={`shrink-0 px-4 py-2.5 rounded-xl text-sm font-medium transition-all duration-200 ${
                  activeDay === i
                    ? 'bg-primary-600 text-white shadow-lg shadow-primary-500/25'
                    : 'bg-slate-800 text-slate-400 hover:bg-slate-700 border border-slate-700'
                }`}
              >
                <span className="block font-bold">Day {i + 1}</span>
                <span className="text-xs opacity-75">{format(new Date(day.date), 'MMM d')}</span>
              </button>
            ))}
          </div>

          {/* Current Day */}
          {currentDay && (
            <div className="card p-6">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-lg font-semibold text-slate-100">
                  Day {activeDay + 1} — {format(new Date(currentDay.date), 'EEEE, MMM d')}
                </h2>
                <button onClick={() => setShowAddStop(true)} className="btn-primary text-sm py-2" id="add-stop-btn">
                  + Add Stop
                </button>
              </div>

              {(currentDay.stops || []).length === 0 ? (
                <div className="text-center py-10 text-slate-500">
                  <p className="text-3xl mb-3">📍</p>
                  <p>No stops yet. Add your first stop!</p>
                </div>
              ) : (
                <div className="space-y-3">
                  {currentDay.stops.map((stop, si) => (
                    <div key={stop._id || si} className="glass p-4 flex items-start gap-3 group">
                      <div className="w-8 h-8 rounded-full bg-primary-600/20 border border-primary-500/30 flex items-center justify-center text-sm font-bold text-primary-400 shrink-0">
                        {si + 1}
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="font-semibold text-slate-100">{stop.name}</p>
                        <p className="text-sm text-slate-400 flex items-center gap-2 mt-0.5">
                          <span>📍 {stop.location}</span>
                          <span>·</span>
                          <span>{TRANSPORT_ICONS[stop.transportMode]} {stop.transportMode}</span>
                          <span>·</span>
                          <span>⏱ {stop.durationHours}h</span>
                        </p>
                        {stop.weather?.temp && (
                          <p className="text-xs text-blue-400 mt-1">
                            🌡 {stop.weather.temp}°C · {stop.weather.description}
                          </p>
                        )}
                        {stop.notes && <p className="text-xs text-slate-500 mt-1 italic">{stop.notes}</p>}
                      </div>
                      <button
                        onClick={() => removeStopMutation.mutate({ dayIndex: activeDay, stopId: stop._id })}
                        className="btn-danger p-1.5 opacity-0 group-hover:opacity-100 transition-opacity"
                        id={`remove-stop-${stop._id}`}
                      >
                        🗑️
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Right sidebar: Map + Weather */}
        <div className="space-y-4">
          {/* Map */}
          <div className="card overflow-hidden">
            <div className="p-4 border-b border-slate-700/50">
              <h3 className="font-semibold text-slate-200">🗺️ Trip Map</h3>
            </div>
            <MapContainer center={mapCenter} zoom={5} style={{ height: '300px' }} scrollWheelZoom={false}>
              <TileLayer url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />
              {allStopsWithCoords.map((stop, i) => (
                <Marker key={i} position={[stop.lat, stop.lng]}>
                  <Popup>{stop.name}</Popup>
                </Marker>
              ))}
              {allStopsWithCoords.length > 1 && (
                <Polyline positions={allStopsWithCoords.map(s => [s.lat, s.lng])} color="#6366f1" />
              )}
            </MapContainer>
          </div>

          {/* Weather Forecast */}
          <div className="card p-5">
            <h3 className="font-semibold text-slate-200 mb-4">🌤️ Weather Forecast</h3>
            {weatherData?.forecast ? (
              <div className="space-y-2">
                {weatherData.forecast.slice(0, 5).map((day, i) => (
                  <div key={i} className="flex items-center justify-between py-2 border-b border-slate-700/30 last:border-0">
                    <div className="flex items-center gap-2">
                      {day.icon && <img src={WEATHER_ICON_URL(day.icon)} alt={day.description} className="w-8 h-8" />}
                      <div>
                        <p className="text-sm font-medium text-slate-200">{format(new Date(day.date), 'EEE, MMM d')}</p>
                        <p className="text-xs text-slate-500 capitalize">{day.description}</p>
                      </div>
                    </div>
                    <span className="text-lg font-bold text-amber-400">{day.temp}°C</span>
                  </div>
                ))}
                {weatherData.mock && <p className="text-xs text-slate-600 text-center mt-2">Mock data — add API key for real forecast</p>}
              </div>
            ) : (
              <div className="text-center py-4 text-slate-500">
                <p className="text-2xl mb-2">🌡️</p>
                <p className="text-sm">Loading forecast...</p>
              </div>
            )}
          </div>

          {/* Trip Stats */}
          <div className="card p-5">
            <h3 className="font-semibold text-slate-200 mb-3">📊 Trip Stats</h3>
            <div className="space-y-2 text-sm">
              <div className="flex justify-between"><span className="text-slate-400">Duration</span><span className="text-slate-200 font-medium">{trip.days?.length} days</span></div>
              <div className="flex justify-between"><span className="text-slate-400">Total Budget</span><span className="text-emerald-400 font-medium">${trip.totalBudget?.toFixed(0)} {trip.currency}</span></div>
              <div className="flex justify-between"><span className="text-slate-400">Total Stops</span><span className="text-slate-200 font-medium">{(trip.days || []).reduce((acc, d) => acc + (d.stops?.length || 0), 0)}</span></div>
              <div className="flex justify-between"><span className="text-slate-400">Visibility</span><span className={trip.isPublic ? 'text-green-400 font-medium' : 'text-slate-400 font-medium'}>{trip.isPublic ? 'Public 🌐' : 'Private 🔒'}</span></div>
            </div>
          </div>
        </div>
      </div>

      {/* Add Stop Modal */}
      {showAddStop && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-fade-in">
          <div className="card p-6 w-full max-w-md animate-slide-up">
            <div className="flex items-center justify-between mb-5">
              <h3 className="text-lg font-semibold text-slate-100">📍 Add Stop — Day {activeDay + 1}</h3>
              <button onClick={() => setShowAddStop(false)} className="btn-ghost p-1.5">✕</button>
            </div>
            <div className="space-y-3" id="add-stop-form">
              <div>
                <label className="label">Stop Name *</label>
                <input className="input" placeholder="Eiffel Tower" value={stopForm.name}
                  onChange={(e) => setStopForm({ ...stopForm, name: e.target.value })} id="stop-name-input" />
              </div>
              <div>
                <label className="label">Location / City *</label>
                <input className="input" placeholder="Paris, France" value={stopForm.location}
                  onChange={(e) => setStopForm({ ...stopForm, location: e.target.value })} id="stop-location-input" />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="label">Transport</label>
                  <select className="input" value={stopForm.transportMode}
                    onChange={(e) => setStopForm({ ...stopForm, transportMode: e.target.value })}>
                    {Object.entries(TRANSPORT_ICONS).map(([k, v]) => (
                      <option key={k} value={k}>{v} {k}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="label">Duration (hrs)</label>
                  <input type="number" min="0.5" step="0.5" className="input" value={stopForm.durationHours}
                    onChange={(e) => setStopForm({ ...stopForm, durationHours: parseFloat(e.target.value) })} />
                </div>
              </div>
              <div>
                <label className="label">Notes</label>
                <textarea className="input resize-none" rows={2} placeholder="Visit time, tickets..."
                  value={stopForm.notes} onChange={(e) => setStopForm({ ...stopForm, notes: e.target.value })} />
              </div>
              <div className="flex gap-3 pt-2">
                <button onClick={() => setShowAddStop(false)} className="btn-secondary flex-1">Cancel</button>
                <button
                  onClick={() => { if (stopForm.name && stopForm.location) addStopMutation.mutate(stopForm); }}
                  className="btn-primary flex-1"
                  disabled={addStopMutation.isPending || !stopForm.name || !stopForm.location}
                  id="add-stop-submit"
                >
                  {addStopMutation.isPending ? 'Adding...' : '+ Add Stop'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
