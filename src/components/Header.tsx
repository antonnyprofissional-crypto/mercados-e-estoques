import React from 'react';
import { ShoppingCart, Package, LayoutDashboard, Database, Store } from 'lucide-react';
import { SupabaseConfig } from '../types';

interface HeaderProps {
  activeTab: 'dashboard' | 'estoque' | 'vendas';
  setActiveTab: (tab: 'dashboard' | 'estoque' | 'vendas') => void;
  supabaseConfig: SupabaseConfig;
  onOpenSupabaseModal: () => void;
  lowStockCount: number;
}

export const Header: React.FC<HeaderProps> = ({
  activeTab,
  setActiveTab,
  supabaseConfig,
  onOpenSupabaseModal,
  lowStockCount,
}) => {
  return (
    <header className="sticky top-0 z-40 bg-[#0A0A0A]/95 backdrop-blur-md border-b border-neutral-800 transition-colors">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-20">
          {/* Logo Brand */}
          <div className="flex items-center gap-3 cursor-pointer" onClick={() => setActiveTab('dashboard')}>
            <div className="p-2.5 bg-emerald-950/60 border border-emerald-800/80 text-emerald-400 rounded flex items-center justify-center">
              <Store className="w-5 h-5" />
            </div>
            <div>
              <h1 className="text-2xl font-serif italic text-emerald-500 tracking-tight leading-none">
                MercadoPro
              </h1>
              <p className="text-[10px] uppercase tracking-[0.2em] text-neutral-500 mt-1 font-medium">
                Gestão de Ativos & PDV
              </p>
            </div>
          </div>

          {/* Navigation Tabs */}
          <nav className="flex items-center gap-1 bg-[#111111] p-1 rounded border border-neutral-800">
            <button
              onClick={() => setActiveTab('dashboard')}
              className={`flex items-center gap-2.5 px-3.5 py-2 rounded text-xs font-medium transition-all ${
                activeTab === 'dashboard'
                  ? 'bg-neutral-900 border border-neutral-800 text-emerald-400 shadow-sm'
                  : 'text-neutral-500 hover:text-neutral-200'
              }`}
            >
              <div className={`w-2 h-2 rounded-full ${activeTab === 'dashboard' ? 'bg-emerald-500' : 'bg-neutral-700'}`} />
              <LayoutDashboard className="w-4 h-4 hidden sm:block" />
              <span>Dashboard</span>
            </button>

            <button
              onClick={() => setActiveTab('estoque')}
              className={`flex items-center gap-2.5 px-3.5 py-2 rounded text-xs font-medium transition-all relative ${
                activeTab === 'estoque'
                  ? 'bg-neutral-900 border border-neutral-800 text-emerald-400 shadow-sm'
                  : 'text-neutral-500 hover:text-neutral-200'
              }`}
            >
              <div className={`w-2 h-2 rounded-full ${activeTab === 'estoque' ? 'bg-emerald-500' : 'bg-neutral-700'}`} />
              <Package className="w-4 h-4 hidden sm:block" />
              <span>Estoque</span>
              {lowStockCount > 0 && (
                <span className="px-1.5 py-0.2 text-[10px] font-mono font-bold bg-amber-500/20 text-amber-400 border border-amber-500/30 rounded">
                  {lowStockCount}
                </span>
              )}
            </button>

            <button
              onClick={() => setActiveTab('vendas')}
              className={`flex items-center gap-2.5 px-3.5 py-2 rounded text-xs font-medium transition-all ${
                activeTab === 'vendas'
                  ? 'bg-emerald-600 text-white shadow-md shadow-emerald-950/50'
                  : 'text-neutral-500 hover:text-neutral-200'
              }`}
            >
              <div className={`w-2 h-2 rounded-full ${activeTab === 'vendas' ? 'bg-white' : 'bg-neutral-700'}`} />
              <ShoppingCart className="w-4 h-4 hidden sm:block" />
              <span>Vendas (PDV)</span>
            </button>
          </nav>

          {/* Supabase Connection Status Button */}
          <div className="flex items-center gap-2">
            <button
              onClick={onOpenSupabaseModal}
              title="Configurar Conexão com Supabase"
              className={`inline-flex items-center gap-2.5 px-3.5 py-2 rounded border text-[11px] font-mono transition-all ${
                supabaseConfig.conectado
                  ? 'bg-[#111111] border-neutral-800 text-neutral-300 hover:border-emerald-800'
                  : 'bg-[#111111] border-neutral-800 text-neutral-400 hover:border-neutral-700'
              }`}
            >
              <div className={`w-2 h-2 rounded-full ${supabaseConfig.conectado ? 'bg-emerald-500 animate-pulse' : 'bg-neutral-600'}`} />
              <Database className="w-3.5 h-3.5 text-neutral-400" />
              <span className="hidden md:inline">
                {supabaseConfig.conectado ? 'Supabase: Conectado' : 'Supabase: Offline'}
              </span>
            </button>
          </div>
        </div>
      </div>
    </header>
  );
};
