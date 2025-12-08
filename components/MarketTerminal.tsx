
import React, { useState } from 'react';
import { EconomyState, OrderSide, RewindDerivative } from '../types';
import { TrendingUp, TrendingDown, DollarSign, Clock, Shield, Briefcase, X } from 'lucide-react';
import { AreaChart, Area, XAxis, YAxis, Tooltip, ResponsiveContainer } from 'recharts';

interface MarketTerminalProps {
  state: EconomyState;
  currentTick: number;
  onPlaceOrder: (side: OrderSide, amount: number) => void;
  onMintDerivative: (targetTick: number, expiryOffset: number) => void;
  onClose: () => void;
}

const MarketTerminal: React.FC<MarketTerminalProps> = ({ state, currentTick, onPlaceOrder, onMintDerivative, onClose }) => {
  const [tradeAmount, setTradeAmount] = useState(100);
  const [activeTab, setActiveTab] = useState<'SPOT' | 'DERIVATIVES'>('SPOT');
  const [optionDuration, setOptionDuration] = useState(500);

  const estimatedCost = tradeAmount * state.computeSpotPrice;
  const canAfford = state.balance >= estimatedCost;
  const canSell = state.computeInventory >= tradeAmount;

  return (
    <div className="absolute top-20 right-96 w-[400px] glass-panel p-0 flex flex-col overflow-hidden animate-in fade-in slide-in-from-right duration-300 z-40 border-l border-[#FFD700]">
      
      {/* HEADER */}
      <div className="bg-[#FFD700]/10 p-3 border-b border-[#FFD700]/30 flex justify-between items-center">
         <div className="flex items-center gap-2 text-[#FFD700]">
            <DollarSign size={18} />
            <span className="font-bold tracking-widest text-sm">CHRONOS MARKET</span>
         </div>
         <button onClick={onClose} className="text-gray-400 hover:text-white"><X size={16}/></button>
      </div>

      {/* TICKER TAPE */}
      <div className="bg-black/50 p-2 flex justify-between items-center text-xs font-mono">
         <div className="flex flex-col">
             <span className="text-gray-500">LIQUIDITY ($CHRON)</span>
             <span className="text-white text-lg font-bold">${state.balance.toFixed(2)}</span>
         </div>
         <div className="flex flex-col text-right">
             <span className="text-gray-500">COMPUTE STOCK</span>
             <span className={`${state.computeInventory < 100 ? 'text-red-500 animate-pulse' : 'text-[#00E6FF]'}`}>
                 {state.computeInventory} TICKS
             </span>
         </div>
      </div>

      {/* CHART */}
      <div className="h-32 bg-[#050508] border-b border-white/10 relative">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={state.marketHistory}>
              <defs>
                <linearGradient id="colorPrice" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#FFD700" stopOpacity={0.3}/>
                  <stop offset="95%" stopColor="#FFD700" stopOpacity={0}/>
                </linearGradient>
              </defs>
              <XAxis dataKey="tick" hide />
              <YAxis hide domain={['auto', 'auto']} />
              <Area 
                type="stepAfter" 
                dataKey="price" 
                stroke="#FFD700" 
                strokeWidth={2} 
                fillOpacity={1} 
                fill="url(#colorPrice)" 
                isAnimationActive={false}
              />
            </AreaChart>
         </ResponsiveContainer>
         <div className="absolute top-2 right-2 text-xs font-bold text-[#FFD700]">
             SPOT: ${state.computeSpotPrice.toFixed(2)} / 100t
         </div>
      </div>

      {/* TABS */}
      <div className="flex border-b border-white/10">
          <button 
             onClick={() => setActiveTab('SPOT')}
             className={`flex-1 py-2 text-xs font-bold ${activeTab === 'SPOT' ? 'bg-[#FFD700]/20 text-[#FFD700]' : 'text-gray-500 hover:text-gray-300'}`}
          >
              SPOT TRADING
          </button>
          <button 
             onClick={() => setActiveTab('DERIVATIVES')}
             className={`flex-1 py-2 text-xs font-bold ${activeTab === 'DERIVATIVES' ? 'bg-[#FFD700]/20 text-[#FFD700]' : 'text-gray-500 hover:text-gray-300'}`}
          >
              DERIVATIVES
          </button>
      </div>

      {/* CONTENT */}
      <div className="p-4 bg-[#020304]">
          {activeTab === 'SPOT' && (
              <div className="space-y-4">
                  <div className="flex justify-between items-center text-xs">
                      <span className="text-gray-500">ORDER SIZE (TICKS)</span>
                      <input 
                         type="number" 
                         value={tradeAmount} 
                         onChange={e => setTradeAmount(parseInt(e.target.value))}
                         className="bg-white/5 border border-white/10 rounded px-2 py-1 w-20 text-right text-white"
                      />
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                      <button 
                         onClick={() => onPlaceOrder('BUY', tradeAmount)}
                         disabled={!canAfford}
                         className={`p-3 rounded border flex flex-col items-center justify-center gap-1 transition-all ${
                             canAfford 
                             ? 'border-[#00FF88] bg-[#00FF88]/10 text-[#00FF88] hover:bg-[#00FF88]/20' 
                             : 'border-white/5 text-gray-600 cursor-not-allowed'
                         }`}
                      >
                          <TrendingUp size={16}/>
                          <div className="text-[10px] font-bold">BUY</div>
                          <div className="text-[9px]">Est: ${estimatedCost.toFixed(1)}</div>
                      </button>

                      <button 
                         onClick={() => onPlaceOrder('SELL', tradeAmount)}
                         disabled={!canSell}
                         className={`p-3 rounded border flex flex-col items-center justify-center gap-1 transition-all ${
                             canSell 
                             ? 'border-[#FF003C] bg-[#FF003C]/10 text-[#FF003C] hover:bg-[#FF003C]/20' 
                             : 'border-white/5 text-gray-600 cursor-not-allowed'
                         }`}
                      >
                          <TrendingDown size={16}/>
                          <div className="text-[10px] font-bold">SELL</div>
                          <div className="text-[9px]">Est: ${estimatedCost.toFixed(1)}</div>
                      </button>
                  </div>
              </div>
          )}

          {activeTab === 'DERIVATIVES' && (
              <div className="space-y-4">
                  <div className="p-3 bg-white/5 rounded border border-white/10">
                      <div className="flex items-center gap-2 text-[#FFD700] mb-2 text-xs font-bold">
                          <Shield size={14}/> REWIND CALL OPTION
                      </div>
                      <p className="text-[9px] text-gray-400 mb-3">
                          Hedge against entropy inflation. Locks in a low rewind cost to Tick {currentTick} for the next {optionDuration} ticks.
                      </p>
                      
                      <div className="flex items-center justify-between mb-3">
                          <span className="text-[10px] text-gray-500">DURATION</span>
                          <input 
                             type="range" min="100" max="1000" step="100"
                             value={optionDuration} 
                             onChange={e => setOptionDuration(parseInt(e.target.value))}
                             className="w-24"
                          />
                          <span className="text-[10px] text-white font-mono">{optionDuration}t</span>
                      </div>

                      <button 
                         onClick={() => onMintDerivative(currentTick, optionDuration)}
                         className="w-full py-2 bg-[#FFD700]/20 border border-[#FFD700] text-[#FFD700] rounded text-xs font-bold hover:bg-[#FFD700]/30"
                      >
                          MINT CONTRACT (-${(optionDuration * 0.1).toFixed(0)})
                      </button>
                  </div>

                  {/* Portfolio List */}
                  <div className="space-y-1 max-h-32 overflow-y-auto">
                      <div className="text-[9px] text-gray-500 font-bold mb-1 flex items-center gap-1"><Briefcase size={10}/> PORTFOLIO</div>
                      {state.portfolio.map(contract => (
                          <div key={contract.id} className="flex justify-between items-center p-2 bg-white/5 rounded text-[10px] border-l-2 border-[#FFD700]">
                              <div>
                                  <div className="text-white">TARGET: T-{contract.targetTick}</div>
                                  <div className="text-gray-500">EXPIRES: T-{contract.expiryTick}</div>
                              </div>
                              <div className="text-[#FFD700] font-mono">STRIKE: ${contract.strikePrice}</div>
                          </div>
                      ))}
                      {state.portfolio.length === 0 && <div className="text-[9px] text-gray-600 italic">No active contracts.</div>}
                  </div>
              </div>
          )}
      </div>

    </div>
  );
};

export default MarketTerminal;
