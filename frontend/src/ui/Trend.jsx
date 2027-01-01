import { CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';

/** One measure over time. `data` is oldest first: [{ label, value, note }]. */
export default function Trend({ data, domain, ticks, format = String, label }) {
  return (
    <div className="trend" role="img" aria-label={`${label}. Latest: ${format(data.findLast((d) => d.value != null)?.value)}.`}>
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={data} margin={{ top: 8, right: 12, bottom: 0, left: 0 }}>
          <CartesianGrid stroke="#D5E4E5" vertical={false} />
          <XAxis dataKey="label" tick={{ fontSize: 13, fill: '#4B6A70' }} axisLine={false} tickLine={false} minTickGap={24} />
          <YAxis domain={domain} ticks={ticks} tickFormatter={format} width={84} tick={{ fontSize: 13, fill: '#4B6A70' }} axisLine={false} tickLine={false} />
          <Tooltip formatter={(value, _, item) => [`${format(value)}${item.payload.note ? `: ${item.payload.note}` : ''}`, label]}
            contentStyle={{ border: 0, borderRadius: 10, boxShadow: '0 4px 20px rgb(15 74 82 / .18)', maxWidth: 280, whiteSpace: 'normal' }} />
          <Line dataKey="value" stroke="#1D7C82" strokeWidth={2.5} dot={{ r: 4, fill: '#1D7C82', strokeWidth: 0 }} connectNulls isAnimationActive={false} />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}
