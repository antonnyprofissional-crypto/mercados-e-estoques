import React, { useState, useEffect } from 'react';
import { Header } from './components/Header';
import { DashboardView } from './components/DashboardView';
import { EstoqueView } from './components/EstoqueView';
import { VendasView } from './components/VendasView';
import { SupabaseModal } from './components/SupabaseModal';
import { Produto, Venda, Categoria, SupabaseConfig } from './types';
import {
  getProdutos,
  getVendas,
  getCategorias,
  subscribeDataChanges,
} from './services/dataService';
import { getSavedSupabaseConfig } from './lib/supabaseClient';

export default function App() {
  const [activeTab, setActiveTab] = useState<'dashboard' | 'estoque' | 'vendas'>('dashboard');
  const [produtos, setProdutos] = useState<Produto[]>([]);
  const [vendas, setVendas] = useState<Venda[]>([]);
  const [categorias, setCategorias] = useState<Categoria[]>([]);
  const [supabaseConfig, setSupabaseConfig] = useState<SupabaseConfig>(getSavedSupabaseConfig());
  const [isSupabaseModalOpen, setIsSupabaseModalOpen] = useState(false);
  const [loading, setLoading] = useState(true);

  const reloadData = async () => {
    try {
      const [prodsData, vendasData, catsData] = await Promise.all([
        getProdutos(),
        getVendas(),
        getCategorias(),
      ]);
      setProdutos(prodsData);
      setVendas(vendasData);
      setCategorias(catsData);
      setSupabaseConfig(getSavedSupabaseConfig());
    } catch (err) {
      console.error('Erro ao carregar dados do sistema:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    reloadData();
    const unsubscribe = subscribeDataChanges(() => {
      reloadData();
    });
    return () => unsubscribe();
  }, []);

  const lowStockCount = produtos.filter(p => p.quantidade <= p.estoque_minimo).length;

  return (
    <div className="min-h-screen bg-[#0A0A0A] text-neutral-200 flex flex-col font-sans selection:bg-emerald-500 selection:text-black">
      {/* Top Header Navbar */}
      <Header
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        supabaseConfig={supabaseConfig}
        onOpenSupabaseModal={() => setIsSupabaseModalOpen(true)}
        lowStockCount={lowStockCount}
      />

      {/* Main Content View */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6">
        {loading ? (
          <div className="flex flex-col items-center justify-center py-28 text-neutral-500 gap-3">
            <div className="w-8 h-8 border-2 border-emerald-500 border-t-transparent rounded-full animate-spin" />
            <span className="text-xs font-mono uppercase tracking-widest text-neutral-400">Carregando MercadoPro...</span>
          </div>
        ) : (
          <>
            {activeTab === 'dashboard' && (
              <DashboardView
                produtos={produtos}
                vendas={vendas}
                categorias={categorias}
                onNavigateTo={setActiveTab}
              />
            )}

            {activeTab === 'estoque' && (
              <EstoqueView
                produtos={produtos}
                categorias={categorias}
                onDataChanged={reloadData}
              />
            )}

            {activeTab === 'vendas' && (
              <VendasView
                produtos={produtos}
                onDataChanged={reloadData}
              />
            )}
          </>
        )}
      </main>

      {/* Footer */}
      <footer className="py-4 border-t border-neutral-800/80 text-center text-[10px] uppercase tracking-widest text-neutral-500 bg-[#0A0A0A]">
        <p>MercadoPro &bull; Gestão de Ativos, Estoque e Ponto de Venda (PDV)</p>
      </footer>

      {/* Supabase Connection Setup Modal */}
      <SupabaseModal
        isOpen={isSupabaseModalOpen}
        onClose={() => setIsSupabaseModalOpen(false)}
        onConfigUpdated={reloadData}
      />
    </div>
  );
}
