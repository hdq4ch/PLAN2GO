import { useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import {
  PieChart, Pie, Cell, Tooltip, ResponsiveContainer,
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Legend,
} from 'recharts';
import api from '../services/api';
import toast from 'react-hot-toast';

const CATEGORY_COLORS = {
  lodging: '#6366f1', food: '#f59e0b', transport: '#10b981',
  activities: '#8b5cf6', misc: '#64748b',
};

const CATEGORY_ICONS = {
  lodging: '🏨', food: '🍽️', transport: '🚗', activities: '🎭', misc: '📦',
};

const CustomTooltip = ({ active, payload }) => {
  if (!active || !payload?.length) return null;
  return (
    <div className="card p-3 text-sm">
      <p className="font-semibold text-slate-200">{payload[0].name}</p>
      <p className="text-emerald-400">${payload[0].value?.toFixed(2)}</p>
    </div>
  );
};

export default function BudgetDashboardPage() {
  const { id } = useParams();
  const queryClient = useQueryClient();
  const [showAdd, setShowAdd] = useState(false);
  const { register, handleSubmit, reset, formState: { errors } } = useForm();

  const { data: tripData } = useQuery({
    queryKey: ['trip', id],
    queryFn: async () => { const r = await api.get(`/trips/${id}`); return r.data.data; },
  });

  const { data: summary, isLoading } = useQuery({
    queryKey: ['budget-summary', id],
    queryFn: async () => { const r = await api.get(`/budget/${id}/summary`); return r.data.data; },
  });

  const { data: expenses } = useQuery({
    queryKey: ['budget-expenses', id],
    queryFn: async () => { const r = await api.get(`/budget/${id}`); return r.data.data; },
  });

  const addMutation = useMutation({
    mutationFn: (data) => api.post(`/budget/${id}`, data),
    onSuccess: () => {
      queryClient.invalidateQueries(['budget-summary', id]);
      queryClient.invalidateQueries(['budget-expenses', id]);
      toast.success('Expense added!');
      reset();
      setShowAdd(false);
    },
    onError: (err) => toast.error(err.response?.data?.message || 'Failed to add expense'),
  });

  const deleteMutation = useMutation({
    mutationFn: (expId) => api.delete(`/budget/expense/${expId}`),
    onSuccess: () => {
      queryClient.invalidateQueries(['budget-summary', id]);
      queryClient.invalidateQueries(['budget-expenses', id]);
      toast.success('Expense removed');
    },
  });

  const onAdd = (data) => addMutation.mutate({ ...data, amount: parseFloat(data.amount) });

  const pieData = summary?.byCategory?.map((c) => ({
    name: `${CATEGORY_ICONS[c.category]} ${c.category}`,
    value: c.total,
    color: CATEGORY_COLORS[c.category],
  })) || [];

  const barData = summary?.dailyBreakdown?.map((d) => ({
    day: `Day ${d.dayIndex + 1}`,
    spent: d.total,
  })) || [];

  const percentUsed = parseFloat(summary?.percentUsed || 0);
  const progressColor = percentUsed >= 90 ? 'bg-red-500' : percentUsed >= 70 ? 'bg-amber-500' : 'bg-emerald-500';

  return (
    <div className="page-section animate-fade-in">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 mb-8">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <Link to="/dashboard" className="text-slate-500 hover:text-slate-300 text-sm">← Trips</Link>
            <span className="text-slate-700">/</span>
            <Link to={`/trips/${id}`} className="text-slate-500 hover:text-slate-300 text-sm">{tripData?.title}</Link>
            <span className="text-slate-700">/</span>
            <span className="text-sm text-slate-400">Budget</span>
          </div>
          <h1 className="text-3xl font-display font-bold text-slate-100">💰 Budget Dashboard</h1>
          <p className="text-slate-400 mt-1">{tripData?.title}</p>
        </div>
        <button onClick={() => setShowAdd(true)} className="btn-primary" id="add-expense-btn">
          + Add Expense
        </button>
      </div>

      {isLoading ? (
        <div className="flex items-center justify-center py-20">
          <div className="w-8 h-8 border-4 border-primary-500 border-t-transparent rounded-full animate-spin" />
        </div>
      ) : (
        <>
          {/* Summary Cards */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
            {[
              { label: 'Trip Budget', value: `$${summary?.tripBudget?.toFixed(0) || 0}`, icon: '🎯', color: 'text-primary-400' },
              { label: 'Total Spent', value: `$${summary?.totalSpent?.toFixed(0) || 0}`, icon: '💸', color: 'text-amber-400' },
              { label: 'Remaining', value: `$${summary?.remaining?.toFixed(0) || 0}`, icon: '💰', color: summary?.remaining >= 0 ? 'text-emerald-400' : 'text-red-400' },
              { label: 'Used', value: `${summary?.percentUsed || 0}%`, icon: '📊', color: percentUsed >= 90 ? 'text-red-400' : 'text-violet-400' },
            ].map((s) => (
              <div key={s.label} className="card p-5">
                <p className="text-2xl mb-1">{s.icon}</p>
                <p className={`text-2xl font-display font-bold ${s.color}`}>{s.value}</p>
                <p className="text-sm text-slate-400">{s.label}</p>
              </div>
            ))}
          </div>

          {/* Progress Bar */}
          <div className="card p-5 mb-6">
            <div className="flex justify-between text-sm mb-2">
              <span className="text-slate-400">Budget Progress</span>
              <span className={`font-semibold ${percentUsed >= 90 ? 'text-red-400' : 'text-slate-200'}`}>{percentUsed}%</span>
            </div>
            <div className="progress-bar">
              <div
                className={`progress-fill ${progressColor}`}
                style={{ width: `${Math.min(percentUsed, 100)}%` }}
              />
            </div>
            {percentUsed >= 90 && (
              <p className="text-sm text-red-400 mt-2">⚠️ You&apos;ve used {percentUsed}% of your budget!</p>
            )}
          </div>

          {/* Charts */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
            {/* Pie Chart */}
            <div className="card p-6">
              <h3 className="font-semibold text-slate-200 mb-4">Spending by Category</h3>
              {pieData.length === 0 ? (
                <div className="text-center py-8 text-slate-500">No expenses yet</div>
              ) : (
                <ResponsiveContainer width="100%" height={240}>
                  <PieChart>
                    <Pie data={pieData} dataKey="value" nameKey="name" cx="50%" cy="50%" outerRadius={90} paddingAngle={3}>
                      {pieData.map((entry, i) => (
                        <Cell key={i} fill={entry.color} />
                      ))}
                    </Pie>
                    <Tooltip content={<CustomTooltip />} />
                    <Legend iconType="circle" iconSize={10} wrapperStyle={{ fontSize: '12px', color: '#94a3b8' }} />
                  </PieChart>
                </ResponsiveContainer>
              )}
            </div>

            {/* Bar Chart */}
            <div className="card p-6">
              <h3 className="font-semibold text-slate-200 mb-4">Daily Spending</h3>
              {barData.length === 0 ? (
                <div className="text-center py-8 text-slate-500">No daily data</div>
              ) : (
                <ResponsiveContainer width="100%" height={240}>
                  <BarChart data={barData} margin={{ top: 5, right: 10, left: -10, bottom: 5 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#334155" />
                    <XAxis dataKey="day" tick={{ fill: '#64748b', fontSize: 12 }} />
                    <YAxis tick={{ fill: '#64748b', fontSize: 12 }} />
                    <Tooltip content={<CustomTooltip />} />
                    <Bar dataKey="spent" fill="#6366f1" radius={[4, 4, 0, 0]} name="Spent ($)" />
                  </BarChart>
                </ResponsiveContainer>
              )}
            </div>
          </div>

          {/* Category Breakdown */}
          {summary?.byCategory?.length > 0 && (
            <div className="card p-6 mb-8">
              <h3 className="font-semibold text-slate-200 mb-4">Category Breakdown</h3>
              <div className="space-y-3">
                {summary.byCategory.map((cat) => {
                  const pct = summary.totalSpent > 0 ? (cat.total / summary.totalSpent) * 100 : 0;
                  return (
                    <div key={cat.category}>
                      <div className="flex justify-between text-sm mb-1">
                        <span className="text-slate-300">{CATEGORY_ICONS[cat.category]} {cat.category} ({cat.count} items)</span>
                        <span className="text-slate-200 font-medium">${cat.total.toFixed(2)}</span>
                      </div>
                      <div className="progress-bar">
                        <div
                          className="progress-fill"
                          style={{ width: `${pct}%`, backgroundColor: CATEGORY_COLORS[cat.category] }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Expense List */}
          <div className="card p-6">
            <h3 className="font-semibold text-slate-200 mb-4">All Expenses ({expenses?.length || 0})</h3>
            {(!expenses || expenses.length === 0) ? (
              <div className="text-center py-8 text-slate-500">No expenses yet. Add your first expense!</div>
            ) : (
              <div className="space-y-2 max-h-96 overflow-y-auto scrollbar-hide">
                {expenses.map((exp) => (
                  <div key={exp._id} className="glass flex items-center gap-3 p-3 group">
                    <span className="text-xl">{CATEGORY_ICONS[exp.category]}</span>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-slate-200 truncate">{exp.note || exp.category}</p>
                      <p className="text-xs text-slate-500">{exp.category} · {new Date(exp.date).toLocaleDateString()}</p>
                    </div>
                    <span className="font-semibold text-amber-400">${exp.amount.toFixed(2)} {exp.currency}</span>
                    <button
                      onClick={() => deleteMutation.mutate(exp._id)}
                      className="btn-danger p-1.5 opacity-0 group-hover:opacity-100 transition-opacity text-xs"
                      id={`del-expense-${exp._id}`}
                    >
                      🗑️
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </>
      )}

      {/* Add Expense Modal */}
      {showAdd && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-fade-in">
          <div className="card p-6 w-full max-w-md animate-slide-up">
            <div className="flex items-center justify-between mb-5">
              <h3 className="text-lg font-semibold text-slate-100">💸 Add Expense</h3>
              <button onClick={() => { setShowAdd(false); reset(); }} className="btn-ghost p-1.5">✕</button>
            </div>
            <form onSubmit={handleSubmit(onAdd)} className="space-y-4" id="add-expense-form">
              <div>
                <label className="label">Category *</label>
                <select className="input" {...register('category', { required: true })}>
                  {Object.entries(CATEGORY_ICONS).map(([k, v]) => (
                    <option key={k} value={k}>{v} {k}</option>
                  ))}
                </select>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="label">Amount *</label>
                  <input type="number" min="0" step="0.01" className="input" placeholder="50.00"
                    {...register('amount', { required: 'Amount required', min: 0 })} id="expense-amount" />
                  {errors.amount && <p className="text-xs text-red-400 mt-1">{errors.amount.message}</p>}
                </div>
                <div>
                  <label className="label">Currency</label>
                  <select className="input" {...register('currency')}>
                    {['USD', 'EUR', 'GBP', 'INR', 'JPY', 'CAD', 'AUD'].map((c) => <option key={c}>{c}</option>)}
                  </select>
                </div>
              </div>
              <div>
                <label className="label">Date *</label>
                <input type="date" className="input" {...register('date', { required: true })} />
              </div>
              <div>
                <label className="label">Note</label>
                <input className="input" placeholder="Hotel booking, dinner at..." {...register('note')} />
              </div>
              <div className="flex gap-3">
                <button type="button" onClick={() => { setShowAdd(false); reset(); }} className="btn-secondary flex-1">Cancel</button>
                <button type="submit" className="btn-primary flex-1" disabled={addMutation.isPending} id="add-expense-submit">
                  {addMutation.isPending ? 'Adding...' : '+ Add'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
