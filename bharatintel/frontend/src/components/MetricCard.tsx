export default function MetricCard({ label, value, change, changeColor = 'text-muted' }: {
  label: string; value: string; change?: string; changeColor?: string;
}) {
  return (
    <div className="bg-bg2 border border-border rounded-xl p-3.5">
      <div className="text-[10px] font-semibold text-muted uppercase tracking-widest mb-1.5">{label}</div>
      <div className="text-xl font-bold tracking-tight">{value}</div>
      {change && <div className={`text-xs font-mono mt-0.5 ${changeColor}`}>{change}</div>}
    </div>
  );
}
