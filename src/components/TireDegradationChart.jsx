import React, { useState, useEffect } from 'react';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';
import { api } from '../api';
import CarLoader from './CarLoader';

export default function TireDegradationChart({ year, event, session }) {
  const [data, setData] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    const loadData = async () => {
      setLoading(true);
      const res = await api.getTireDegradation(year, event, session);
      if (active) {
        setData(Array.isArray(res) ? res : []);
        setLoading(false);
      }
    };
    if (year && event && session) loadData();
    return () => {
      active = false;
    };
  }, [year, event, session]);

  if (loading) {
    return (
      <div className="f1-panel h-80 flex items-center justify-center">
        <CarLoader label="Modeling Tyre Degradation..." />
      </div>
    );
  }

  return (
    <div className="f1-panel p-5">
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-f1-heading text-base text-white flex items-center gap-2">
          <span className="w-1 h-4 bg-[#E10600] rounded-full" />
          Tyre Pace & Degradation Curve
        </h3>
        <span className="text-[11px] font-mono text-slate-400 uppercase">Median Clean Lap (s)</span>
      </div>
      <div className="h-72">
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={data} margin={{ top: 5, right: 16, left: -10, bottom: 5 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="#1E2230" vertical={false} />
            <XAxis dataKey="lap" stroke="#64748B" tick={{ fill: '#64748B', fontSize: 11 }} />
            <YAxis stroke="#64748B" tick={{ fill: '#64748B', fontSize: 11 }} domain={['auto', 'auto']} />
            <Tooltip
              contentStyle={{
                backgroundColor: '#0E1018',
                border: '1px solid #232736',
                borderRadius: '8px',
                fontSize: '12px',
              }}
            />
            <Legend wrapperStyle={{ fontSize: '12px' }} />
            <Line connectNulls type="monotone" dataKey="soft" stroke="#EF4444" strokeWidth={2} dot={false} name="Soft" />
            <Line connectNulls type="monotone" dataKey="medium" stroke="#EAB308" strokeWidth={2} dot={false} name="Medium" />
            <Line connectNulls type="monotone" dataKey="hard" stroke="#F8FAFC" strokeWidth={2} dot={false} name="Hard" />
            <Line connectNulls type="monotone" dataKey="intermediate" stroke="#22C55E" strokeWidth={2} dot={false} name="Inter" />
            <Line connectNulls type="monotone" dataKey="wet" stroke="#3B82F6" strokeWidth={2} dot={false} name="Wet" />
          </LineChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
