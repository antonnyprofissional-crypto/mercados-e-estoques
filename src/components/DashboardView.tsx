import React, { useState } from 'react';
import {
  DollarSign, TrendingUp, Package, AlertTriangle, ShoppingCart,
  BarChart3, PieChart as PieChartIcon, Calendar, ArrowUpRight, ArrowDownRight, Layers, FileText
} from 'lucide-react';
import {
  ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip,
  Cell, PieChart, Pie, Legend
} from 'recharts';
import { Produto, Venda, Categoria } from '../types';
import { EmptyState } from './EmptyState';

interface DashboardViewProps {
  produtos: Produto[];
  vendas: Venda[];
  categorias: Categoria[];
  onNavigateTo: (tab: 'estoque' | 'vendas') => void;
}

export const DashboardView: React.FC<DashboardViewProps> = ({
  produtos,
  vendas,
  categorias,
  onNavigateTo,
}) => {
  const [periodo, setPeriodo] = useState<'hoje' | '7dias' | '30dias' | 'todos'>('todos');

  // Filter sales based on period
  const vendasFiltradas = vendas.filter(v => {
    if (v.status !== 'concluida') return false;
    if (periodo === 'todos') return true;

    const dataVenda = new Date(v.data_venda);
    const agora = new Date();

    if (periodo === 'hoje') {
      return dataVenda.toDateString() === agora.toDateString();
    }
    if (periodo === '7dias') {
      const seteDiasAtras = new Date(agora.getTime() - 7 * 24 * 60 * 60 * 1000);
      return dataVenda >= seteDiasAtras;
    }
    if (periodo === '30dias') {
      const trintaDiasAtras = new Date(agora.getTime() - 30 * 24 * 60 * 60 * 1000);
      return dataVenda >= trintaDiasAtras;
    }
    return true;
  });

  // Financial Metrics
  const faturamentoTotal = vendasFiltradas.reduce((acc, v) => acc + v.total, 0);
  const totalVendasConcluidas = vendasFiltradas.length;

  // Inventory Valuation Metrics
  const totalItensEstoque = produtos.reduce((acc, p) => acc + p.quantidade, 0);
  const valorEstoqueCusto = produtos.reduce((acc, p) => acc + p.preco_custo * p.quantidade, 0);
  const valorEstoqueVenda = produtos.reduce((acc, p) => acc + p.preco_venda * p.quantidade, 0);
  const lucroProjetadoEstoque = valorEstoqueVenda - valorEstoqueCusto;

  // Low stock products
  const produtosEstoqueBaixo = produtos.filter(p => p.quantidade <= p.estoque_minimo);

  // Chart Data 1: Sales by Payment Method
  const paymentMap: Record<string, number> = {};
  vendasFiltradas.forEach(v => {
    const key = v.forma_pagamento.replace('_', ' ').toUpperCase();
    paymentMap[key] = (paymentMap[key] || 0) + v.total;
  });

  const chartPagamentos = Object.keys(paymentMap).map(key => ({
    name: key,
    valor: paymentMap[key],
  }));

  const COLORS_PAGAMENTOS = ['#10b981', '#3b82f6', '#8b5cf6', '#f59e0b', '#ec4899'];

  // Chart Data 2: Top Selling Products
  const productSalesMap: Record<string, { nome: string; quantidade: number; faturamento: number }> = {};
  vendasFiltradas.forEach(v => {
    v.itens.forEach(item => {
      if (!productSalesMap[item.produto_nome]) {
        productSalesMap[item.produto_nome] = {
          nome: item.produto_nome,
          quantidade: 0,
          faturamento: 0,
        };
      }
      productSalesMap[item.produto_nome].quantidade += item.quantidade;
      productSalesMap[item.produto_nome].faturamento += item.subtotal;
    });
  });

  const topProdutosVendidos = Object.values(productSalesMap)
    .sort((a, b) => b.quantidade - a.quantidade)
    .slice(0, 5);

  // Chart Data 3: Stock Distribution by Category
  const categoryStockMap: Record<string, number> = {};
  produtos.forEach(p => {
    categoryStockMap[p.categoria] = (categoryStockMap[p.categoria] || 0) + p.quantidade;
  });

  const chartCategorias = Object.keys(categoryStockMap).map(cat => ({
    name: cat,
    quantidade: categoryStockMap[cat],
  }));

  const isDataEmpty = produtos.length === 0 && vendas.length === 0;

  return (
    <div className="space-y-6">
      {/* Top Banner / Filter Bar */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-[#111111] p-6 rounded border border-neutral-800">
        <div>
          <h1 className="text-xl font-serif italic text-white flex items-center gap-2">
            Visão Geral do Sistema
          </h1>
          <p className="text-xs text-neutral-500 mt-1">
            Relatórios e métricas gerados em tempo real via dados MercadoPro
          </p>
        </div>

        {/* Period selector */}
        <div className="flex items-center gap-1 bg-[#0A0A0A] p-1 rounded border border-neutral-800 text-xs">
          <button
            onClick={() => setPeriodo('hoje')}
            className={`px-3 py-1.5 rounded text-xs font-medium transition-all ${
              periodo === 'hoje'
                ? 'bg-neutral-900 text-emerald-400 border border-neutral-800 shadow-sm'
                : 'text-neutral-500 hover:text-neutral-200'
            }`}
          >
            Hoje
          </button>
          <button
            onClick={() => setPeriodo('7dias')}
            className={`px-3 py-1.5 rounded text-xs font-medium transition-all ${
              periodo === '7dias'
                ? 'bg-neutral-900 text-emerald-400 border border-neutral-800 shadow-sm'
                : 'text-neutral-500 hover:text-neutral-200'
            }`}
          >
            7 Dias
          </button>
          <button
            onClick={() => setPeriodo('30dias')}
            className={`px-3 py-1.5 rounded text-xs font-medium transition-all ${
              periodo === '30dias'
                ? 'bg-neutral-900 text-emerald-400 border border-neutral-800 shadow-sm'
                : 'text-neutral-500 hover:text-neutral-200'
            }`}
          >
            30 Dias
          </button>
          <button
            onClick={() => setPeriodo('todos')}
            className={`px-3 py-1.5 rounded text-xs font-medium transition-all ${
              periodo === 'todos'
                ? 'bg-neutral-900 text-emerald-400 border border-neutral-800 shadow-sm'
                : 'text-neutral-500 hover:text-neutral-200'
            }`}
          >
            Todo o Histórico
          </button>
        </div>
      </div>

      {isDataEmpty ? (
        <EmptyState
          type="dashboard"
          title="Sem informações para gerar relatórios"
          description="Você ainda não cadastrou produtos nem efetuou vendas. O dashboard apresentará os gráficos e estatísticas assim que você cadastrar o primeiro produto no estoque."
          actionLabel="Cadastrar Produto no Estoque"
          onAction={() => onNavigateTo('estoque')}
          secondaryActionLabel="Ir para o Caixa (PDV)"
          onSecondaryAction={() => onNavigateTo('vendas')}
        />
      ) : (
        <>
          {/* Key Metrics Cards Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {/* 1. Faturamento Total */}
            <div className="p-6 bg-[#111111] border border-neutral-800 rounded flex flex-col justify-between">
              <span className="text-[10px] uppercase tracking-widest text-neutral-500 font-semibold">
                Faturamento Mensal
              </span>
              <div className="mt-4">
                <span className="text-3xl font-serif text-white">
                  R$ {faturamentoTotal.toFixed(2)}
                </span>
                <p className="text-[11px] text-neutral-500 mt-1 italic">
                  {totalVendasConcluidas} transações registradas ({periodo})
                </p>
              </div>
            </div>

            {/* 2. Valor do Estoque (Custo vs Venda) */}
            <div className="p-6 bg-[#111111] border border-neutral-800 rounded flex flex-col justify-between">
              <span className="text-[10px] uppercase tracking-widest text-neutral-500 font-semibold">
                Valor do Estoque
              </span>
              <div className="mt-4">
                <span className="text-3xl font-serif text-white">
                  R$ {valorEstoqueVenda.toFixed(2)}
                </span>
                <p className="text-[11px] text-neutral-500 mt-1 italic">
                  Custo: R$ {valorEstoqueCusto.toFixed(2)} | Proj: R$ {lucroProjetadoEstoque.toFixed(2)}
                </p>
              </div>
            </div>

            {/* 3. Produtos Cadastrados */}
            <div className="p-6 bg-[#111111] border border-neutral-800 rounded flex flex-col justify-between">
              <span className="text-[10px] uppercase tracking-widest text-neutral-500 font-semibold">
                Itens em Estoque
              </span>
              <div className="mt-4">
                <span className="text-3xl font-serif text-white">
                  {produtos.length} SKUs
                </span>
                <p className="text-[11px] text-neutral-500 mt-1 italic">
                  Total de {totalItensEstoque} unidades/kg ativas
                </p>
              </div>
            </div>

            {/* 4. Alert Estoque Baixo */}
            <div
              onClick={() => onNavigateTo('estoque')}
              className="p-6 bg-[#111111] border border-neutral-800 rounded flex flex-col justify-between cursor-pointer hover:border-amber-500/80 transition-all"
            >
              <span className="text-[10px] uppercase tracking-widest text-neutral-500 font-semibold">
                Estoque Mínimo
              </span>
              <div className="mt-4">
                <span className="text-3xl font-serif text-amber-400">
                  {produtosEstoqueBaixo.length} Alertas
                </span>
                <p className="text-[11px] text-neutral-500 mt-1 italic">
                  Clique para visualizar repor
                </p>
              </div>
            </div>
          </div>

          {/* Charts Section */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Top 5 Products Chart */}
            <div className="bg-[#111111] p-6 border border-neutral-800 rounded space-y-4">
              <div className="flex items-center justify-between pb-3 border-b border-neutral-800">
                <div>
                  <h3 className="font-serif italic text-base text-white flex items-center gap-2">
                    <BarChart3 className="w-4 h-4 text-emerald-500" />
                    Produtos Mais Vendidos
                  </h3>
                  <p className="text-[10px] uppercase tracking-widest text-neutral-500 mt-0.5">Ranking por Volume</p>
                </div>
              </div>

              {topProdutosVendidos.length === 0 ? (
                <div className="py-12 text-center text-neutral-500 text-xs italic">
                  Nenhuma venda realizada ainda neste período.
                </div>
              ) : (
                <div className="h-64">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={topProdutosVendidos} layout="vertical" margin={{ left: 10 }}>
                      <XAxis type="number" hide />
                      <YAxis
                        dataKey="nome"
                        type="category"
                        width={120}
                        tick={{ fontSize: 11, fill: '#a3a3a3' }}
                      />
                      <Tooltip
                        formatter={(val: any) => [`${val} un`, 'Vendas']}
                        contentStyle={{
                          backgroundColor: '#111111',
                          borderRadius: '4px',
                          border: '1px solid #262626',
                          color: '#e5e5e5',
                          fontSize: '12px',
                        }}
                      />
                      <Bar dataKey="quantidade" fill="#10b981" radius={[0, 4, 4, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              )}
            </div>

            {/* Payment Method Pie Chart */}
            <div className="bg-[#111111] p-6 border border-neutral-800 rounded space-y-4">
              <div className="flex items-center justify-between pb-3 border-b border-neutral-800">
                <div>
                  <h3 className="font-serif italic text-base text-white flex items-center gap-2">
                    <PieChartIcon className="w-4 h-4 text-emerald-500" />
                    Formas de Pagamento
                  </h3>
                  <p className="text-[10px] uppercase tracking-widest text-neutral-500 mt-0.5">Distribuição Financeira</p>
                </div>
              </div>

              {chartPagamentos.length === 0 ? (
                <div className="py-12 text-center text-neutral-500 text-xs italic">
                  Nenhum registro de venda para analisar pagamentos.
                </div>
              ) : (
                <div className="h-64">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={chartPagamentos}
                        dataKey="valor"
                        nameKey="name"
                        cx="50%"
                        cy="50%"
                        outerRadius={80}
                        label={({ name, percent }) => `${name} (${(percent * 100).toFixed(0)}%)`}
                      >
                        {chartPagamentos.map((entry, index) => (
                          <Cell
                            key={`cell-${index}`}
                            fill={COLORS_PAGAMENTOS[index % COLORS_PAGAMENTOS.length]}
                          />
                        ))}
                      </Pie>
                      <Tooltip
                        formatter={(val: any) => [`R$ ${Number(val).toFixed(2)}`, 'Faturamento']}
                        contentStyle={{
                          backgroundColor: '#111111',
                          borderRadius: '4px',
                          border: '1px solid #262626',
                          color: '#e5e5e5',
                          fontSize: '12px',
                        }}
                      />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
              )}
            </div>
          </div>

          {/* Registered Products Inventory Summary Table */}
          <div className="bg-[#111111] border border-neutral-800 rounded p-6 space-y-4">
            <div className="flex items-center justify-between border-b border-neutral-800 pb-3">
              <div>
                <h3 className="font-serif italic text-base text-white flex items-center gap-2">
                  <FileText className="w-4 h-4 text-emerald-500" />
                  Relatório Sintético do Estoque
                </h3>
                <p className="text-[10px] uppercase tracking-widest text-neutral-500 mt-0.5">
                  Preços e Potencial do Ativo
                </p>
              </div>

              <button
                onClick={() => onNavigateTo('estoque')}
                className="text-xs text-emerald-400 font-mono uppercase tracking-wider hover:underline"
              >
                Gerenciar Estoque &rarr;
              </button>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-[#0A0A0A] text-neutral-500 font-semibold uppercase tracking-wider border-b border-neutral-800 text-[10px]">
                  <tr>
                    <th className="px-4 py-3">Produto</th>
                    <th className="px-4 py-3">Categoria</th>
                    <th className="px-4 py-3 text-right">Preço Venda</th>
                    <th className="px-4 py-3 text-center">Em Estoque</th>
                    <th className="px-4 py-3 text-right">Valor Total em Estoque</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-neutral-800/60 text-neutral-300">
                  {produtos.map(p => (
                    <tr key={p.id} className="hover:bg-neutral-900/50">
                      <td className="px-4 py-3 font-semibold text-neutral-100">
                        {p.nome}
                      </td>
                      <td className="px-4 py-3 text-neutral-500">{p.categoria}</td>
                      <td className="px-4 py-3 text-right font-mono">
                        R$ {p.preco_venda.toFixed(2)}
                      </td>
                      <td className="px-4 py-3 text-center font-bold">
                        {p.quantidade} {p.unidade_medida}
                      </td>
                      <td className="px-4 py-3 text-right font-mono font-bold text-emerald-400">
                        R$ {(p.preco_venda * p.quantidade).toFixed(2)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}
    </div>
  );
};
