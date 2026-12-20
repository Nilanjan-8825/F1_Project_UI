import React, { useState, useEffect } from 'react';
import { api } from '../api';
import { CloudRain, Wind, Thermometer, Droplets } from 'lucide-react';
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import CarLoader, { useGantryPhase } from './CarLoader';

export default function WeatherWidget({ year, event, session }) {
  const [data, setData] = useState([]);
  const [loading, setLoading] = useState(true);
  const gantryPhase = useGantryPhase(loading, data.length > 0, 460);

  useEffect(() => {
    let active = true;
    const loadData = async () => {
      setLoading(true);
      const res = await api.getWeather(year, event, session);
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

  if (gantryPhase !== 'ready') {
    return (
      <div className="f1-panel h-72 flex items-center justify-center">
        <CarLoader
          status={gantryPhase === 'verified' ? 'verified' : 'loading'}
          label="Loading Track Meteorology..."
          verifiedLabel="Track Meteorology Verified — Green Light"
        />
      </div>
    );
  }

  const current = data.length > 0 ? data[data.length - 1] : null;

  return (
    <div className="f1-panel p-5 flex flex-col justify-between h-full">
      <div>
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-f1-heading text-base text-white flex items-center gap-2">
            <span className="w-1 h-4 bg-[#00E5FF] rounded-full" />
            Track & Air Meteorology
          </h3>
          {current?.rainfall ? (
            <div className="flex items-center gap-1.5 px-2.5 py-1 bg-sky-500/20 text-sky-300 border border-sky-500/40 rounded-md text-xs font-mono font-bold uppercase">
              <CloudRain className="w-3.5 h-3.5" />
              Wet Track
            </div>
          ) : (
            <span className="text-[11px] font-mono uppercase text-emerald-400 bg-emerald-500/10 border border-emerald-500/30 px-2.5 py-0.5 rounded-md">
              Dry Conditions
            </span>
          )}
        </div>

        {current && (
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-4">
            <div className="bg-[#0D0F17] border border-[#1E2230] rounded-lg p-3">
              <span className="text-slate-400 text-[11px] font-mono uppercase flex items-center gap-1.5">
                <Thermometer className="w-3.5 h-3.5 text-[#00E5FF]" /> Air
              </span>
              <span className="text-lg font-mono font-bold text-white mt-1 block tabular-nums">
                {current.airTemp ?? '--'}°C
              </span>
            </div>
            <div className="bg-[#0D0F17] border border-[#1E2230] rounded-lg p-3">
              <span className="text-slate-400 text-[11px] font-mono uppercase flex items-center gap-1.5">
                <Thermometer className="w-3.5 h-3.5 text-[#FF8000]" /> Track
              </span>
              <span className="text-lg font-mono font-bold text-white mt-1 block tabular-nums">
                {current.trackTemp ?? '--'}°C
              </span>
            </div>
            <div className="bg-[#0D0F17] border border-[#1E2230] rounded-lg p-3">
              <span className="text-slate-400 text-[11px] font-mono uppercase flex items-center gap-1.5">
                <Droplets className="w-3.5 h-3.5 text-sky-400" /> Humidity
              </span>
              <span className="text-lg font-mono font-bold text-white mt-1 block tabular-nums">
                {current.humidity ?? '--'}%
              </span>
            </div>
            <div className="bg-[#0D0F17] border border-[#1E2230] rounded-lg p-3">
              <span className="text-slate-400 text-[11px] font-mono uppercase flex items-center gap-1.5">
                <Wind className="w-3.5 h-3.5 text-slate-300" /> Wind
              </span>
              <span className="text-lg font-mono font-bold text-white mt-1 block tabular-nums">
                {current.windSpeed ?? '--'} m/s
              </span>
            </div>
          </div>
        )}
      </div>

      <div className="h-36">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={data} margin={{ top: 4, right: 8, left: -22, bottom: 0 }}>
            <defs>
              <linearGradient id="airGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#00E5FF" stopOpacity={0.28} />
                <stop offset="95%" stopColor="#00E5FF" stopOpacity={0} />
              </linearGradient>
              <linearGradient id="trackGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#FF8000" stopOpacity={0.22} />
                <stop offset="95%" stopColor="#FF8000" stopOpacity={0} />
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" stroke="#1E2230" vertical={false} />
            <XAxis dataKey="time" stroke="#64748B" tick={{ fill: '#64748B', fontSize: 11 }} />
            <YAxis stroke="#64748B" tick={{ fill: '#64748B', fontSize: 11 }} domain={['auto', 'auto']} />
            <Tooltip
              contentStyle={{
                backgroundColor: '#0E1018',
                border: '1px solid #232736',
                borderRadius: '8px',
                fontSize: '12px',
              }}
            />
            <Area type="monotone" dataKey="trackTemp" stroke="#FF8000" strokeWidth={2} fill="url(#trackGrad)" name="Track °C" />
            <Area type="monotone" dataKey="airTemp" stroke="#00E5FF" strokeWidth={2} fill="url(#airGrad)" name="Air °C" />
          </AreaChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
