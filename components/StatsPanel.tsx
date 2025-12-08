
import React from 'react';
import { LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer, AreaChart, Area } from 'recharts';
import { SimulationStats } from '../types';
import { Activity, Users, Database, Zap } from 'lucide-react';
import { COLORS } from '../constants';

interface StatsPanelProps {
  history: SimulationStats[];
  current: SimulationStats;
}

const StatCard: React.FC<{ label: string; value: string | number; icon: React.ReactNode; color: string }> = ({ label, value, icon, color }) => (
  <div className="glass-panel p-3 rounded flex flex-col justify-between relative overflow-hidden group">
      <div className="absolute top-0 right-0 p-1 opacity-20 group-hover:opacity-100 transition-opacity" style={{ color }}>{icon}</div>
      <div className="text-[10px] text-gray-400 font-bold uppercase tracking-widest">{label}</div>
      <div className="text-2xl font-mono text-white flex items-baseline gap-1" style={{ textShadow: `0 0 10px ${color}80` }}>
          {value} 
      </div>
      <div className="absolute bottom-0 left-0 w-full h-[2px] opacity-50" style={{ backgroundColor: color }}></div>
  </div>
);

const StatsPanel: React.FC<StatsPanelProps> = ({ history, current }) => {
  const recentHistory = history.slice(-60);

  return (
    <div className="w-full h-full flex gap-4">
      {/* LEFT: KPI CARDS */}
      <div className="w-64 grid grid-cols-2 grid-rows-2 gap-2">
         <StatCard label="POPULATION" value={current.entityCount} icon={<Users size={16}/>} color={COLORS.secondary} />
         <StatCard label="AVG ENERGY" value={current.avgEnergy.toFixed(0)} icon={<Zap size={16}/>} color={COLORS.primary} />
         <StatCard label="ENTROPY" value={current.totalEntropy.toFixed(2)} icon={<Database size={16}/>} color={COLORS.danger} />
         <StatCard label="SIM TICK" value={current.tick} icon={<Activity size={16}/>} color={COLORS.accent} />
      </div>

      {/* RIGHT: LIVE GRAPH */}
      <div className="flex-1 glass-panel rounded p-1 relative">
         <div className="absolute top-2 left-4 text-[10px] text-[#00E6FF] font-bold tracking-[0.2em] flex items-center gap-2">
            <Activity size={12} className="animate-pulse"/> LIVE TELEMETRY
         </div>
         <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={recentHistory}>
              <defs>
                <linearGradient id="colorPop" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor={COLORS.secondary} stopOpacity={0.3}/>
                  <stop offset="95%" stopColor={COLORS.secondary} stopOpacity={0}/>
                </linearGradient>
                <linearGradient id="colorEng" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor={COLORS.primary} stopOpacity={0.3}/>
                  <stop offset="95%" stopColor={COLORS.primary} stopOpacity={0}/>
                </linearGradient>
              </defs>
              <XAxis dataKey="tick" hide />
              <YAxis hide domain={['auto', 'auto']} />
              <Tooltip 
                contentStyle={{ backgroundColor: 'rgba(2,3,4,0.9)', borderColor: '#333', color: '#fff', fontSize: '10px' }} 
                itemStyle={{ padding: 0 }}
              />
              <Area type="monotone" dataKey="entityCount" stroke={COLORS.secondary} strokeWidth={2} fillOpacity={1} fill="url(#colorPop)" />
              <Area type="monotone" dataKey="avgEnergy" stroke={COLORS.primary} strokeWidth={2} fillOpacity={1} fill="url(#colorEng)" />
            </AreaChart>
         </ResponsiveContainer>
      </div>
    </div>
  );
};

export default StatsPanel;
