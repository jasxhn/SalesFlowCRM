// the number boxes on the dashboard
// usage: <StatCard label="Total Revenue" value="₹4,16,100" hint="From 14 sales" color="green" />
export default function StatCard({ label, value, hint, color = 'blue' }) {
  return (
    <div className={`stat-card stat-${color}`}>
      <div className="stat-label">{label}</div>
      <div className="stat-value">{value}</div>
      {hint && <div className="stat-hint">{hint}</div>}
    </div>
  );
}