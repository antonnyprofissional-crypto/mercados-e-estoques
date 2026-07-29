import React, { useState, useEffect, useRef } from 'react';
import {
  Search, ShoppingCart, Plus, Minus, Trash2, CheckCircle, CreditCard,
  Banknote, QrCode, FileText, Ban, Eye, X, Calculator, Tag, Sparkles
} from 'lucide-react';
import { Produto, Venda, FormaPagamento, ItemVenda } from '../types';
import { registrarVenda, getVendas, cancelarVenda } from '../services/dataService';
import { EmptyState } from './EmptyState';
import { ReceiptModal } from './ReceiptModal';

interface VendasViewProps {
  produtos: Produto[];
  onDataChanged: () => void;
}

interface CartItem {
  produto: Produto;
  quantidade: number;
}

export const VendasView: React.FC<VendasViewProps> = ({ produtos, onDataChanged }) => {
  const [subTab, setSubTab] = useState<'pdv' | 'historico'>('pdv');

  // Search and filter
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('todas');
  const searchInputRef = useRef<HTMLInputElement>(null);

  // Cart State
  const [cart, setCart] = useState<CartItem[]>([]);
  const [descontoTipo, setDescontoTipo] = useState<'fixo' | 'percentual'>('fixo');
  const [descontoValor, setDescontoValor] = useState<number>(0);
  const [formaPagamento, setFormaPagamento] = useState<FormaPagamento>('dinheiro');
  const [valorPago, setValorPago] = useState<string>('');
  const [observacoes, setObservacoes] = useState('');

  // Completed sale for receipt modal
  const [vendaConcluida, setVendaConcluida] = useState<Venda | null>(null);
  const [isReceiptModalOpen, setIsReceiptModalOpen] = useState(false);

  // History state
  const [historicoVendas, setHistoricoVendas] = useState<Venda[]>([]);
  const [selectedVendaDetail, setSelectedVendaDetail] = useState<Venda | null>(null);

  useEffect(() => {
    loadHistorico();
  }, []);

  const loadHistorico = async () => {
    const list = await getVendas();
    setHistoricoVendas(list);
  };

  // Categories list derived from products
  const categoriasUnicas = Array.from(new Set(produtos.map(p => p.categoria)));

  // Filtered available products
  const availableProducts = produtos.filter(p => {
    const matchesSearch =
      p.nome.toLowerCase().includes(searchTerm.toLowerCase()) ||
      p.codigo_barras.includes(searchTerm);
    const matchesCategory = selectedCategory === 'todas' || p.categoria === selectedCategory;
    return matchesSearch && matchesCategory;
  });

  // Handle barcode quick scan
  const handleSearchKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter' && searchTerm.trim()) {
      const exactMatch = produtos.find(p => p.codigo_barras === searchTerm.trim());
      if (exactMatch) {
        addToCart(exactMatch);
        setSearchTerm('');
      } else if (availableProducts.length === 1) {
        addToCart(availableProducts[0]);
        setSearchTerm('');
      }
    }
  };

  const addToCart = (produto: Produto) => {
    if (produto.quantidade <= 0) return;

    setCart(prevCart => {
      const existing = prevCart.find(item => item.produto.id === produto.id);
      if (existing) {
        // Check stock boundary
        if (existing.quantidade + 1 > produto.quantidade) return prevCart;
        return prevCart.map(item =>
          item.produto.id === produto.id
            ? { ...item, quantidade: item.quantidade + 1 }
            : item
        );
      }
      return [...prevCart, { produto, quantidade: 1 }];
    });
  };

  const updateCartQuantity = (produtoId: string, delta: number) => {
    setCart(prevCart => {
      return prevCart
        .map(item => {
          if (item.produto.id === produtoId) {
            const newQtd = Math.max(0, item.quantidade + delta);
            if (newQtd > item.produto.quantidade) return item; // exceed stock
            return { ...item, quantidade: newQtd };
          }
          return item;
        })
        .filter(item => item.quantidade > 0);
    });
  };

  const removeFromCart = (produtoId: string) => {
    setCart(prevCart => prevCart.filter(item => item.produto.id !== produtoId));
  };

  const clearCart = () => {
    setCart([]);
    setDescontoValor(0);
    setValorPago('');
    setObservacoes('');
  };

  // Calculations
  const subtotalCart = cart.reduce(
    (acc, item) => acc + item.produto.preco_venda * item.quantidade,
    0
  );

  const valorDescontoReal =
    descontoTipo === 'percentual'
      ? (subtotalCart * Math.min(100, Math.max(0, descontoValor))) / 100
      : Math.min(subtotalCart, Math.max(0, descontoValor));

  const totalCart = Math.max(0, subtotalCart - valorDescontoReal);

  const numValorPago = parseFloat(valorPago) || 0;
  const trocoCalculado = formaPagamento === 'dinheiro' && numValorPago > totalCart ? numValorPago - totalCart : 0;

  const handleFinalizeSale = async () => {
    if (cart.length === 0) return;

    if (formaPagamento === 'dinheiro' && numValorPago < totalCart) {
      alert(`O valor pago (R$ ${numValorPago.toFixed(2)}) é inferior ao total da venda (R$ ${totalCart.toFixed(2)}).`);
      return;
    }

    const itensVenda = cart.map(item => ({
      produto_id: item.produto.id,
      produto_nome: item.produto.nome,
      preco_unitario: item.produto.preco_venda,
      quantidade: item.quantidade,
      subtotal: item.produto.preco_venda * item.quantidade,
    }));

    const venda = await registrarVenda({
      itens: itensVenda,
      subtotal: subtotalCart,
      desconto: valorDescontoReal,
      total: totalCart,
      forma_pagamento: formaPagamento,
      valor_pago: formaPagamento === 'dinheiro' ? numValorPago : totalCart,
      troco: trocoCalculado,
      observacoes: observacoes || undefined,
    });

    setVendaConcluida(venda);
    setIsReceiptModalOpen(true);
    clearCart();
    onDataChanged();
    loadHistorico();
  };

  const handleCancelSale = async (vendaId: string) => {
    if (window.confirm('Tem certeza que deseja cancelar esta venda? O estoque dos produtos será estornado automaticamente.')) {
      await cancelarVenda(vendaId);
      onDataChanged();
      loadHistorico();
      if (selectedVendaDetail?.id === vendaId) {
        setSelectedVendaDetail(null);
      }
    }
  };  return (
    <div className="space-y-6">
      {/* Sub-tab Switcher */}
      <div className="flex items-center justify-between border-b border-neutral-800 pb-3">
        <div className="flex items-center gap-2">
          <button
            onClick={() => setSubTab('pdv')}
            className={`px-4 py-2 rounded text-xs font-medium transition-all flex items-center gap-2 ${
              subTab === 'pdv'
                ? 'bg-emerald-600 text-white shadow-sm shadow-emerald-950/50'
                : 'bg-[#111111] border border-neutral-800 text-neutral-400 hover:text-neutral-200'
            }`}
          >
            <ShoppingCart className="w-4 h-4" />
            Caixa PDV
          </button>

          <button
            onClick={() => {
              setSubTab('historico');
              loadHistorico();
            }}
            className={`px-4 py-2 rounded text-xs font-medium transition-all flex items-center gap-2 ${
              subTab === 'historico'
                ? 'bg-emerald-600 text-white shadow-sm shadow-emerald-950/50'
                : 'bg-[#111111] border border-neutral-800 text-neutral-400 hover:text-neutral-200'
            }`}
          >
            <FileText className="w-4 h-4" />
            Histórico de Vendas ({historicoVendas.length})
          </button>
        </div>
      </div>

      {subTab === 'pdv' ? (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left Column: Product Selection & Search (7 Cols) */}
          <div className="lg:col-span-7 space-y-4">
            {/* Search Input */}
            <div className="bg-[#111111] p-4 rounded border border-neutral-800 space-y-3">
              <div className="relative">
                <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-neutral-500" />
                <input
                  ref={searchInputRef}
                  type="text"
                  placeholder="Escaneie o código de barras ou digite para buscar... (Aperte Enter)"
                  value={searchTerm}
                  onChange={e => setSearchTerm(e.target.value)}
                  onKeyDown={handleSearchKeyDown}
                  className="w-full pl-10 pr-4 py-3 bg-[#0A0A0A] border border-neutral-800 rounded text-xs text-neutral-200 placeholder-neutral-600 focus:outline-none focus:border-emerald-500"
                />
              </div>

              {/* Categories Pills */}
              <div className="flex items-center gap-1.5 overflow-x-auto pb-1 text-[11px]">
                <button
                  onClick={() => setSelectedCategory('todas')}
                  className={`px-3 py-1.5 rounded font-medium whitespace-nowrap transition-colors ${
                    selectedCategory === 'todas'
                      ? 'bg-neutral-900 text-emerald-400 border border-neutral-800'
                      : 'bg-[#0A0A0A] text-neutral-400 hover:text-neutral-200 border border-neutral-800'
                  }`}
                >
                  Todas
                </button>
                {categoriasUnicas.map((cat, idx) => (
                  <button
                    key={idx}
                    onClick={() => setSelectedCategory(cat)}
                    className={`px-3 py-1.5 rounded font-medium whitespace-nowrap transition-colors ${
                      selectedCategory === cat
                        ? 'bg-neutral-900 text-emerald-400 border border-neutral-800'
                        : 'bg-[#0A0A0A] text-neutral-400 hover:text-neutral-200 border border-neutral-800'
                    }`}
                  >
                    {cat}
                  </button>
                ))}
              </div>
            </div>

            {/* Product Grid */}
            {produtos.length === 0 ? (
              <EmptyState
                type="vendas"
                title="Estoque sem produtos"
                description="Cadastre seus produtos no módulo de Estoque para disponibilizá-los para venda neste caixa."
              />
            ) : availableProducts.length === 0 ? (
              <EmptyState
                type="filtros"
                title="Nenhum produto encontrado"
                description="Altere os termos de busca para encontrar itens em estoque."
              />
            ) : (
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 max-h-[600px] overflow-y-auto p-1">
                {availableProducts.map(produto => {
                  const outOfStock = produto.quantidade <= 0;
                  const itemInCart = cart.find(i => i.produto.id === produto.id);

                  return (
                    <div
                      key={produto.id}
                      onClick={() => !outOfStock && addToCart(produto)}
                      className={`p-3.5 bg-[#111111] border rounded transition-all select-none flex flex-col justify-between ${
                        outOfStock
                          ? 'opacity-40 border-neutral-800 cursor-not-allowed'
                          : 'border-neutral-800 hover:border-emerald-500/80 cursor-pointer shadow-sm'
                      }`}
                    >
                      <div>
                        <div className="flex items-center justify-between gap-1 mb-1.5">
                          <span className="text-[10px] font-mono text-neutral-500 truncate">
                            {produto.codigo_barras}
                          </span>
                          <span
                            className={`px-1.5 py-0.5 rounded text-[10px] font-mono ${
                              outOfStock
                                ? 'bg-rose-950/60 text-rose-400 border border-rose-800'
                                : 'bg-neutral-900 text-neutral-400 border border-neutral-800'
                            }`}
                          >
                            {outOfStock ? 'Sem estoque' : `${produto.quantidade} ${produto.unidade_medida}`}
                          </span>
                        </div>
                        <h4 className="font-medium text-xs text-neutral-200 line-clamp-2 leading-tight">
                          {produto.nome}
                        </h4>
                      </div>

                      <div className="mt-3 pt-2 border-t border-neutral-800/80 flex items-center justify-between">
                        <span className="text-sm font-mono font-bold text-emerald-400">
                          R$ {produto.preco_venda.toFixed(2)}
                        </span>
                        {itemInCart && (
                          <span className="px-2 py-0.5 bg-emerald-950/80 border border-emerald-800 text-emerald-300 text-[10px] font-mono font-bold rounded">
                            x{itemInCart.quantidade}
                          </span>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Right Column: Active Cart & Checkout Panel (5 Cols) */}
          <div className="lg:col-span-5 bg-[#111111] border border-neutral-800 rounded shadow-sm overflow-hidden flex flex-col min-h-[620px]">
            {/* Cart Header */}
            <div className="p-4 bg-[#0A0A0A] border-b border-neutral-800 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <ShoppingCart className="w-5 h-5 text-emerald-500" />
                <h3 className="font-serif italic text-base text-white">
                  Carrinho de Compras ({cart.reduce((a, b) => a + b.quantidade, 0)})
                </h3>
              </div>

              {cart.length > 0 && (
                <button
                  onClick={clearCart}
                  className="text-xs text-rose-400 hover:underline font-mono"
                >
                  Esvaziar
                </button>
              )}
            </div>

            {/* Cart Items List */}
            <div className="flex-1 p-4 overflow-y-auto space-y-2 text-xs">
              {cart.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-16 text-center text-neutral-500">
                  <ShoppingCart className="w-12 h-12 mb-2 text-neutral-700" />
                  <p className="font-medium text-neutral-300">Carrinho Vazio</p>
                  <p className="text-[11px] max-w-xs text-neutral-500 mt-1">
                    Selecione produtos na lista ao lado ou escaneie um código de barras para iniciar a venda.
                  </p>
                </div>
              ) : (
                cart.map(item => (
                  <div
                    key={item.produto.id}
                    className="p-3 bg-[#0A0A0A] rounded border border-neutral-800 flex items-center justify-between gap-2"
                  >
                    <div className="flex-1 min-w-0">
                      <h5 className="font-medium text-neutral-100 truncate">
                        {item.produto.nome}
                      </h5>
                      <p className="text-[11px] font-mono text-neutral-500">
                        R$ {item.produto.preco_venda.toFixed(2)} / {item.produto.unidade_medida}
                      </p>
                    </div>

                    <div className="flex items-center gap-1 bg-[#111111] p-1 rounded border border-neutral-800">
                      <button
                        onClick={() => updateCartQuantity(item.produto.id, -1)}
                        className="p-1 text-neutral-400 hover:text-white rounded"
                      >
                        <Minus className="w-3 h-3" />
                      </button>
                      <span className="w-7 text-center font-mono font-bold text-white">
                        {item.quantidade}
                      </span>
                      <button
                        onClick={() => updateCartQuantity(item.produto.id, 1)}
                        className="p-1 text-neutral-400 hover:text-white rounded"
                      >
                        <Plus className="w-3 h-3" />
                      </button>
                    </div>

                    <div className="text-right pl-2 font-mono">
                      <p className="font-bold text-neutral-100">
                        R$ {(item.produto.preco_venda * item.quantidade).toFixed(2)}
                      </p>
                      <button
                        onClick={() => removeFromCart(item.produto.id)}
                        className="text-rose-400 hover:text-rose-300 p-0.5"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>

            {/* Cart Footer Checkout Options */}
            <div className="p-4 bg-[#0A0A0A] border-t border-neutral-800 space-y-3 text-xs">
              {/* Discount Input */}
              <div className="flex items-center justify-between gap-2">
                <span className="font-medium text-neutral-300">Desconto:</span>
                <div className="flex items-center gap-1">
                  <select
                    value={descontoTipo}
                    onChange={e => setDescontoTipo(e.target.value as any)}
                    className="px-2 py-1 bg-[#111111] border border-neutral-800 rounded text-xs text-neutral-300"
                  >
                    <option value="fixo">R$ Fixo</option>
                    <option value="percentual">% Porcentagem</option>
                  </select>
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    value={descontoValor || ''}
                    onChange={e => setDescontoValor(parseFloat(e.target.value) || 0)}
                    placeholder="0"
                    className="w-20 px-2 py-1 bg-[#111111] border border-neutral-800 rounded text-right font-mono font-bold text-xs text-neutral-100"
                  />
                </div>
              </div>

              {/* Payment Method Selector */}
              <div>
                <label className="block font-medium text-neutral-300 mb-1.5">
                  Forma de Pagamento
                </label>
                <div className="grid grid-cols-3 gap-1.5">
                  <button
                    type="button"
                    onClick={() => setFormaPagamento('dinheiro')}
                    className={`p-2 rounded border flex flex-col items-center justify-center text-[10px] font-medium transition-all ${
                      formaPagamento === 'dinheiro'
                        ? 'bg-emerald-600 text-white border-emerald-500'
                        : 'bg-[#111111] text-neutral-400 border-neutral-800 hover:text-neutral-200'
                    }`}
                  >
                    <Banknote className="w-3.5 h-3.5 mb-0.5" />
                    Dinheiro
                  </button>

                  <button
                    type="button"
                    onClick={() => setFormaPagamento('pix')}
                    className={`p-2 rounded border flex flex-col items-center justify-center text-[10px] font-medium transition-all ${
                      formaPagamento === 'pix'
                        ? 'bg-emerald-600 text-white border-emerald-500'
                        : 'bg-[#111111] text-neutral-400 border-neutral-800 hover:text-neutral-200'
                    }`}
                  >
                    <QrCode className="w-3.5 h-3.5 mb-0.5" />
                    PIX
                  </button>

                  <button
                    type="button"
                    onClick={() => setFormaPagamento('cartao_credito')}
                    className={`p-2 rounded border flex flex-col items-center justify-center text-[10px] font-medium transition-all ${
                      formaPagamento === 'cartao_credito'
                        ? 'bg-emerald-600 text-white border-emerald-500'
                        : 'bg-[#111111] text-neutral-400 border-neutral-800 hover:text-neutral-200'
                    }`}
                  >
                    <CreditCard className="w-3.5 h-3.5 mb-0.5" />
                    Crédito
                  </button>

                  <button
                    type="button"
                    onClick={() => setFormaPagamento('cartao_debito')}
                    className={`p-2 rounded border flex flex-col items-center justify-center text-[10px] font-medium transition-all ${
                      formaPagamento === 'cartao_debito'
                        ? 'bg-emerald-600 text-white border-emerald-500'
                        : 'bg-[#111111] text-neutral-400 border-neutral-800 hover:text-neutral-200'
                    }`}
                  >
                    <CreditCard className="w-3.5 h-3.5 mb-0.5" />
                    Débito
                  </button>

                  <button
                    type="button"
                    onClick={() => setFormaPagamento('vale_alimentacao')}
                    className={`p-2 rounded border flex flex-col items-center justify-center text-[10px] font-medium transition-all ${
                      formaPagamento === 'vale_alimentacao'
                        ? 'bg-emerald-600 text-white border-emerald-500'
                        : 'bg-[#111111] text-neutral-400 border-neutral-800 hover:text-neutral-200'
                    }`}
                  >
                    <Tag className="w-3.5 h-3.5 mb-0.5" />
                    Vale Aliment.
                  </button>
                </div>
              </div>

              {/* Cash Change Calculator */}
              {formaPagamento === 'dinheiro' && (
                <div className="p-3 bg-[#111111] rounded border border-neutral-800 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="font-medium text-neutral-300">Valor Recebido (R$):</span>
                    <input
                      type="number"
                      step="0.01"
                      placeholder={totalCart.toFixed(2)}
                      value={valorPago}
                      onChange={e => setValorPago(e.target.value)}
                      className="w-28 px-2 py-1 bg-[#0A0A0A] border border-neutral-800 rounded text-right font-mono font-bold text-xs text-white"
                    />
                  </div>
                  {trocoCalculado > 0 && (
                    <div className="flex items-center justify-between font-mono font-bold text-amber-400 pt-1 border-t border-neutral-800">
                      <span>Troco a devolver:</span>
                      <span>R$ {trocoCalculado.toFixed(2)}</span>
                    </div>
                  )}
                </div>
              )}

              {/* Totals Breakdown */}
              <div className="pt-2 space-y-1 border-t border-neutral-800 font-mono">
                <div className="flex justify-between text-neutral-500">
                  <span>Subtotal:</span>
                  <span>R$ {subtotalCart.toFixed(2)}</span>
                </div>
                {valorDescontoReal > 0 && (
                  <div className="flex justify-between text-emerald-400 font-semibold">
                    <span>Desconto:</span>
                    <span>- R$ {valorDescontoReal.toFixed(2)}</span>
                  </div>
                )}
                <div className="flex justify-between font-serif font-bold text-lg text-white pt-1">
                  <span>TOTAL:</span>
                  <span className="text-emerald-400 font-mono font-bold">
                    R$ {totalCart.toFixed(2)}
                  </span>
                </div>
              </div>

              {/* Submit Finalize Sale Button */}
              <button
                type="button"
                disabled={cart.length === 0}
                onClick={handleFinalizeSale}
                className="w-full py-3.5 bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-sm rounded transition-all disabled:opacity-40 flex items-center justify-center gap-2 active:scale-95 shadow-sm shadow-emerald-950/50"
              >
                <CheckCircle className="w-5 h-5" />
                Finalizar Venda (R$ {totalCart.toFixed(2)})
              </button>
            </div>
          </div>
        </div>
      ) : (
        /* History Sub-tab */
        <div className="bg-[#111111] border border-neutral-800 rounded overflow-hidden">
          {historicoVendas.length === 0 ? (
            <EmptyState
              type="vendas"
              title="Nenhuma venda realizada"
              description="Nenhuma venda foi efetuada ainda. Acesse o Caixa PDV para realizar sua primeira venda."
              actionLabel="Ir para o Caixa PDV"
              onAction={() => setSubTab('pdv')}
            />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-[#0A0A0A] text-neutral-500 font-semibold uppercase tracking-widest text-[10px] border-b border-neutral-800">
                  <tr>
                    <th className="px-4 py-3.5">Comprovante</th>
                    <th className="px-4 py-3.5">Data & Hora</th>
                    <th className="px-4 py-3.5 text-center">Itens</th>
                    <th className="px-4 py-3.5">Pagamento</th>
                    <th className="px-4 py-3.5 text-right">Total</th>
                    <th className="px-4 py-3.5 text-center">Status</th>
                    <th className="px-4 py-3.5 text-right">Ações</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-neutral-800/60 text-neutral-300">
                  {historicoVendas.map(venda => (
                    <tr key={venda.id} className="hover:bg-neutral-900/50">
                      <td className="px-4 py-3.5 font-mono font-bold text-neutral-100">
                        {venda.numero_comprovante}
                      </td>
                      <td className="px-4 py-3.5 text-neutral-500 font-mono">
                        {new Date(venda.data_venda).toLocaleString('pt-BR')}
                      </td>
                      <td className="px-4 py-3.5 text-center font-bold font-mono">
                        {venda.itens.reduce((acc, i) => acc + i.quantidade, 0)} un
                      </td>
                      <td className="px-4 py-3.5 font-medium uppercase text-neutral-400">
                        {venda.forma_pagamento.replace('_', ' ')}
                      </td>
                      <td className="px-4 py-3.5 text-right font-mono font-bold text-neutral-100">
                        R$ {venda.total.toFixed(2)}
                      </td>
                      <td className="px-4 py-3.5 text-center">
                        <span
                          className={`px-2.5 py-0.5 rounded text-[10px] font-mono font-bold ${
                            venda.status === 'concluida'
                              ? 'bg-emerald-950/60 text-emerald-400 border border-emerald-800'
                              : 'bg-rose-950/60 text-rose-400 border border-rose-800'
                          }`}
                        >
                          {venda.status === 'concluida' ? 'Concluída' : 'Cancelada'}
                        </span>
                      </td>
                      <td className="px-4 py-3.5 text-right">
                        <div className="flex items-center justify-end gap-2">
                          <button
                            onClick={() => {
                              setVendaConcluida(venda);
                              setIsReceiptModalOpen(true);
                            }}
                            title="Ver Comprovante"
                            className="p-1.5 text-neutral-400 hover:text-emerald-400 hover:bg-neutral-900 rounded"
                          >
                            <Eye className="w-4 h-4" />
                          </button>
                          {venda.status === 'concluida' && (
                            <button
                              onClick={() => handleCancelSale(venda.id)}
                              title="Cancelar Venda (Estornar Estoque)"
                              className="p-1.5 text-neutral-400 hover:text-rose-400 hover:bg-neutral-900 rounded"
                            >
                              <Ban className="w-4 h-4" />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* Printable Receipt Modal */}
      <ReceiptModal
        venda={vendaConcluida}
        isOpen={isReceiptModalOpen}
        onClose={() => setIsReceiptModalOpen(false)}
      />
    </div>
  );
};
