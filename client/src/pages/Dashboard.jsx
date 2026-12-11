import { useEffect, useState } from 'react';
import {
  Bar, BarChart, CartesianGrid, Cell, Legend, Line, LineChart,
  Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis,
} from 'recharts';
import { api } from '../api/api';
import StatCard from '../components/StatCard';
import { formatINR, formatNumber } from '../utils/format';

const PIE_COLORS = ['#4f46e5', '#10b981', '#f59e0b', '#ef4444', '#06b6d4', '#8b5cf6'];
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

// "2026-07" -> "Jul 26"
function monthLabel(m) {
  const [y, mo] = m.split('-');
  return `${MONTHS[Number(mo) - 1]} ${y.slice(2)}`;
}

// axis numbers in Indian short form: 1.5L, 25k
function shortMoney(v) {
  if (v >= 100000) return `${Number((v / 100000).toFixed(1))}L`;
  if (v >= 1000) return `${Number((v / 1000).toFixed(1))}k`;
  return v;
}

function ChartCard({ title, isEmpty, emptyText, children }) {
  return (
    <div className="card chart-card">
      <h3>{title}</h3>
      {isEmpty ? (
        <p className="empty">{emptyText}</p>
      ) : (
        <div className="chart-box">{children}</div>
      )}
    </div>
  );
}

export default function Dashboard() {
  const [data, setData] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    api.get('/dashboard').then(setData).catch((err) => setError(err.message));
  }, []);

  if (error) return <div className="alert alert-error">{error}</div>;
  if (!data) return <p className="empty">Loading...</p>;

  const monthly = data.monthlyRevenue.map((m) => ({ ...m, label: monthLabel(m.month) }));
  const hasLeads = data.leadsByStage.some((s) => s.count > 0);

  return (
    <div>
      <div className="page-header">
        <h2>Dashboard</h2>
      </div>

      <div className="stat-grid">
        <StatCard
          label="Total Revenue"
          value={formatINR(data.totalRevenue)}
          hint={`From ${formatNumber(data.totalSales)} sales`}
          color="green"
        />
        <StatCard
          label="Products Sold"
          value={formatNumber(data.productsSold)}
          hint="Total units"
          color="blue"
        />
        <StatCard label="Customers" value={formatNumber(data.totalCustomers)} color="purple" />
        <StatCard
          label="Leads"
          value={formatNumber(data.totalLeads)}
          hint={`${formatNumber(data.convertedLeads)} converted`}
          color="orange"
        />
        <StatCard
          label="Conversion Rate"
          value={`${data.conversionRate}%`}
          hint="Leads turned into customers"
          color="teal"
        />
        <StatCard
          label="Open Pipeline"
          value={formatINR(data.pipelineValue)}
          hint="Leads still in progress"
          color="red"
        />
      </div>

      <div className="chart-grid">
        <ChartCard title="Monthly Revenue" isEmpty={monthly.length === 0} emptyText="No sales yet.">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={monthly}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="label" />
              <YAxis tickFormatter={shortMoney} />
              <Tooltip formatter={(v) => formatINR(v)} />
              <Line type="monotone" dataKey="revenue" name="Revenue" stroke="#4f46e5" strokeWidth={3} />
            </LineChart>
          </ResponsiveContainer>
        </ChartCard>

        <ChartCard title="Leads by Stage" isEmpty={!hasLeads} emptyText="No leads yet.">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={data.leadsByStage}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="stage" />
              <YAxis allowDecimals={false} />
              <Tooltip />
              <Bar dataKey="count" name="Leads" fill="#f59e0b" />
            </BarChart>
          </ResponsiveContainer>
        </ChartCard>

        <ChartCard
          title="Revenue by Category"
          isEmpty={data.salesByCategory.length === 0}
          emptyText="No sales yet."
        >
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie data={data.salesByCategory} dataKey="revenue" nameKey="category" outerRadius={90}>
                {data.salesByCategory.map((_, i) => (
                  <Cell key={i} fill={PIE_COLORS[i % PIE_COLORS.length]} />
                ))}
              </Pie>
              <Tooltip formatter={(v) => formatINR(v)} />
              <Legend />
            </PieChart>
          </ResponsiveContainer>
        </ChartCard>

        <ChartCard
          title="Top Products (units sold)"
          isEmpty={data.topProducts.length === 0}
          emptyText="No sales yet."
        >
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={data.topProducts}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="product" />
              <YAxis allowDecimals={false} />
              <Tooltip />
              <Bar dataKey="quantity" name="Units sold" fill="#10b981" />
            </BarChart>
          </ResponsiveContainer>
        </ChartCard>
      </div>
    </div>
  );
}