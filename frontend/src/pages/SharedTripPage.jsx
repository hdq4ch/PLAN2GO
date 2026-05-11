import { useParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { format } from 'date-fns';
import api from '../services/api';

const TRANSPORT_ICONS = {
  walking: '🚶', driving: '🚗', cycling: '🚴',
  transit: '🚌', flight: '✈️', boat: '⛵',
};

export default function SharedTripPage() {
  const { token } = useParams();

  const { data: trip, isLoading, error } = useQuery({
    queryKey: ['shared-trip', token],
    queryFn: async () => {
      const r = await api.get(`/trips/shared/${token}`);
      return r.data.data;
    },
    retry: false,
  });

  if (isLoading) return (
    <div className="min-h-screen flex items-center justify-center">
      <div className="w-8 h-8 border-4 border-primary-500 border-t-transparent rounded-full animate-spin" />
    </div>
  );

  if (error) return (
    <div className="min-h-screen flex flex-col items-center justify-center gap-4 px-4">
      <span className="text-5xl">🔒</span>
      <h1 className="text-2xl font-display font-bold text-slate-200">Trip Not Found</h1>
      <p className="text-slate-400">This trip doesn&apos;t exist or is no longer public.</p>
      <a href="/login" className="btn-primary">Sign In to Plan2Go</a>
    </div>
  );

  return (
    <div className="min-h-screen bg-slate-950 py-8 px-4">
      {/* Header Banner */}
      <div className="max-w-3xl mx-auto mb-8">
        <div className="glass p-6 rounded-2xl relative overflow-hidden">
          <div className="absolute top-0 right-0 w-48 h-48 bg-primary-600/10 rounded-full blur-2xl pointer-events-none" />
          <div className="flex items-center gap-3 mb-4">
            <span className="text-3xl">✈️</span>
            <span className="font-display font-bold text-xl text-gradient">Plan2Go</span>
            <span className="badge-green ml-auto">🌐 Shared Itinerary</span>
          </div>
          <h1 className="text-3xl font-display font-bold text-slate-100 mb-2">{trip.title}</h1>
          {trip.description && <p className="text-slate-400 mb-3">{trip.description}</p>}
          <div className="flex flex-wrap gap-4 text-sm text-slate-400">
            <span>📅 {format(new Date(trip.startDate), 'MMM d')} — {format(new Date(trip.endDate), 'MMM d, yyyy')}</span>
            <span>🗓️ {trip.days?.length} days</span>
            {trip.destinations?.length > 0 && (
              <span>📍 {trip.destinations.join(', ')}</span>
            )}
            <span className="text-emerald-400 font-semibold">💰 ${trip.totalBudget?.toFixed(0)} {trip.currency} budget</span>
          </div>
        </div>
      </div>

      {/* Days */}
      <div className="max-w-3xl mx-auto space-y-6">
        {(trip.days || []).map((day, i) => (
          <div key={i} className="card p-6 animate-fade-in">
            <div className="flex items-center gap-3 mb-4 pb-4 border-b border-slate-700/50">
              <div className="w-10 h-10 rounded-xl bg-primary-600/20 border border-primary-500/30 flex items-center justify-center font-display font-bold text-primary-400">
                {i + 1}
              </div>
              <div>
                <h2 className="font-display font-bold text-lg text-slate-100">Day {i + 1}</h2>
                <p className="text-sm text-slate-500">{format(new Date(day.date), 'EEEE, MMMM d, yyyy')}</p>
              </div>
            </div>

            {(!day.stops || day.stops.length === 0) ? (
              <p className="text-slate-600 text-sm py-2">No stops planned for this day.</p>
            ) : (
              <div className="relative">
                {/* Timeline line */}
                <div className="absolute left-4 top-0 bottom-0 w-0.5 bg-slate-700/50" />
                <div className="space-y-4 ml-10">
                  {day.stops.map((stop, si) => (
                    <div key={si} className="relative glass p-4 rounded-xl">
                      {/* Timeline dot */}
                      <div className="absolute -left-[2.65rem] top-4 w-3 h-3 rounded-full bg-primary-500 border-2 border-slate-900" />

                      <div className="flex items-start justify-between gap-3">
                        <div className="flex-1 min-w-0">
                          <p className="font-semibold text-slate-100">{stop.name}</p>
                          <div className="flex flex-wrap gap-3 mt-1 text-sm text-slate-400">
                            <span>📍 {stop.location}</span>
                            <span>{TRANSPORT_ICONS[stop.transportMode]} {stop.transportMode}</span>
                            <span>⏱ {stop.durationHours}h</span>
                          </div>
                          {stop.weather?.temp && (
                            <p className="text-xs text-blue-400 mt-1.5">
                              🌡 {stop.weather.temp}°C — {stop.weather.description}
                            </p>
                          )}
                          {stop.notes && (
                            <p className="text-xs text-slate-500 mt-1.5 italic border-l-2 border-slate-700 pl-2">
                              {stop.notes}
                            </p>
                          )}
                        </div>
                        <span className="text-2xl shrink-0">{TRANSPORT_ICONS[stop.transportMode]}</span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {day.notes && (
              <div className="mt-4 p-3 bg-slate-800/50 rounded-lg border border-slate-700/30">
                <p className="text-xs text-slate-500 italic">{day.notes}</p>
              </div>
            )}
          </div>
        ))}
      </div>

      {/* CTA Footer */}
      <div className="max-w-3xl mx-auto mt-10 text-center glass p-8 rounded-2xl">
        <p className="text-2xl mb-3">🌍</p>
        <h3 className="text-xl font-display font-bold text-slate-200 mb-2">Plan your own adventure</h3>
        <p className="text-slate-400 mb-5 text-sm">Join Plan2Go to create budget-friendly travel itineraries with weather forecasts and cost tracking.</p>
        <a href="/register" className="btn-primary">Start Planning for Free →</a>
      </div>
    </div>
  );
}
