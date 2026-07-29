import React, { useState } from 'react';
import {
  Plus, Search, Filter, AlertTriangle, Edit3, Trash2, Sliders,
  PackageCheck, Calendar, ArrowUpDown, Tag, Download, RefreshCw, Sparkles, Check
} from 'lucide-react';
import { Produto, Categoria } from '../types';
import { addProduto, updateProduto, deleteProduto, addCategoria, exportarDadosJSON } from '../services/dataService';
import { EmptyState } from './EmptyState';
import { StockMovementModal } from './StockMovementModal';

interface EstoqueViewProps {
  produtos: Produto[];
  categorias: Categoria[];
  onDataChanged: () => void;
}

export const EstoqueView: React.FC<EstoqueViewProps> = ({
  produtos,
  categorias,
  onDataChanged,
}) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategoria, setSelectedCategoria] = useState<string>('todas');
  const [onlyLowStock, setOnlyLowStock] = useState(false);

  // Modals state
  const [isProductModalOpen, setIsProductModalOpen] = useState(false);
  const [editingProduto, setEditingProduto] = useState<Produto | null>(null);

  const [isCategoryModalOpen, setIsCategoryModalOpen] = useState(false);
  const [newCategoryName, setNewCategoryName] = useState('');
  const [newCategoryColor, setNewCategoryColor] = useState('#3b82f6');

  const [adjustingProduto, setAdjustingProduto] = useState<Produto | null>(null);

  // Form State for Product
  const [formData, setFormData] = useState({
    codigo_barras: '',
    nome: '',
    categoria: '',
    preco_custo: 0,
    preco_venda: 0,
    quantidade: 0,
    estoque_minimo: 5,
    unidade_medida: 'un',
    data_validade: '',
  });

  // Filtered Products
  const filteredProdutos = produtos.filter(p => {
    const matchesSearch =
      p.nome.toLowerCase().includes(searchTerm.toLowerCase()) ||
      p.codigo_barras.includes(searchTerm);
    const matchesCategory =
      selectedCategoria === 'todas' || p.categoria === selectedCategoria;
    const matchesLowStock = !onlyLowStock || p.quantidade <= p.estoque_minimo;

    return matchesSearch && matchesCategory && matchesLowStock;
  });

  const handleOpenProductModal = (prod: Produto | null = null) => {
    if (prod) {
      setEditingProduto(prod);
      setFormData({
        codigo_barras: prod.codigo_barras,
        nome: prod.nome,
        categoria: prod.categoria,
        preco_custo: prod.preco_custo,
        preco_venda: prod.preco_venda,
        quantidade: prod.quantidade,
        estoque_minimo: prod.estoque_minimo,
        unidade_medida: prod.unidade_medida,
        data_validade: prod.data_validade || '',
      });
    } else {
      setEditingProduto(null);
      // Auto-generate unique EAN-13 barcode
      const randomEan = '789' + Math.floor(1000000000 + Math.random() * 9000000000);
      setFormData({
        codigo_barras: randomEan,
        nome: '',
        categoria: categorias[0]?.nome || 'Mercearia / Alimentos',
        preco_custo: 0,
        preco_venda: 0,
        quantidade: 0,
        estoque_minimo: 5,
        unidade_medida: 'un',
        data_validade: '',
      });
    }
    setIsProductModalOpen(true);
  };

  const handleGenerateBarcode = () => {
    const randomEan = '789' + Math.floor(1000000000 + Math.random() * 9000000000);
    setFormData(prev => ({ ...prev, codigo_barras: randomEan }));
  };

  const handleSaveProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.nome.trim() || !formData.codigo_barras.trim()) return;

    if (editingProduto) {
      await updateProduto({
        ...editingProduto,
        ...formData,
      });
    } else {
      await addProduto(formData);
    }

    setIsProductModalOpen(false);
    onDataChanged();
  };

  const handleDeleteProduct = async (id: string, name: string) => {
    if (window.confirm(`Tem certeza que deseja excluir o produto "${name}" do estoque?`)) {
      await deleteProduto(id);
      onDataChanged();
    }
  };

  const handleSaveCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCategoryName.trim()) return;

    await addCategoria(newCategoryName.trim(), newCategoryColor);
    setNewCategoryName('');
    setIsCategoryModalOpen(false);
    onDataChanged();
  };

  // Profit Margin calculation
  const lucroPercent = formData.preco_custo > 0
    ? (((formData.preco_venda - formData.preco_custo) / formData.preco_custo) * 100).toFixed(1)
    : '0';

  return (
    <div className="space-y-6">
      {/* Top Action Bar */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-[#111111] p-6 rounded border border-neutral-800">
        <div>
          <h1 className="text-xl font-serif italic text-white flex items-center gap-2">
            Controle de Estoque
          </h1>
          <p className="text-xs text-neutral-500 mt-1">
            Cadastre seus produtos, acompanhe a quantidade e gerencie a validade
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={() => setIsCategoryModalOpen(true)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-neutral-900 hover:bg-neutral-800 border border-neutral-800 text-neutral-300 font-medium text-xs rounded transition-all"
          >
            <Tag className="w-4 h-4 text-neutral-400" />
            Nova Categoria
          </button>

          <button
            onClick={exportarDadosJSON}
            title="Exportar backup dos dados em JSON"
            className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-neutral-900 hover:bg-neutral-800 border border-neutral-800 text-neutral-300 font-medium text-xs rounded transition-all"
          >
            <Download className="w-4 h-4 text-neutral-400" />
            Exportar Backup
          </button>

          <button
            onClick={() => handleOpenProductModal()}
            className="inline-flex items-center gap-2 px-4 py-2 bg-emerald-600 hover:bg-emerald-500 text-white font-medium text-xs rounded transition-all active:scale-95 shadow-sm shadow-emerald-950/50"
          >
            <Plus className="w-4 h-4" />
            Cadastrar Produto
          </button>
        </div>
      </div>

      {/* Filters Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-[#111111] p-3.5 rounded border border-neutral-800">
        <div className="relative flex-1">
          <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-neutral-500" />
          <input
            type="text"
            placeholder="Buscar por nome do produto ou código de barras..."
            value={searchTerm}
            onChange={e => setSearchTerm(e.target.value)}
            className="w-full pl-10 pr-4 py-2 bg-[#0A0A0A] border border-neutral-800 rounded text-xs text-neutral-200 placeholder-neutral-600 focus:outline-none focus:border-emerald-500"
          />
        </div>

        <div className="flex items-center gap-2 overflow-x-auto">
          {/* Category Dropdown */}
          <select
            value={selectedCategoria}
            onChange={e => setSelectedCategoria(e.target.value)}
            className="px-3 py-2 bg-[#0A0A0A] border border-neutral-800 rounded text-xs font-medium text-neutral-300 focus:outline-none focus:border-emerald-500"
          >
            <option value="todas">Todas as Categorias</option>
            {categorias.map(cat => (
              <option key={cat.id} value={cat.nome}>
                {cat.nome}
              </option>
            ))}
          </select>

          {/* Low Stock Toggle */}
          <label className="inline-flex items-center gap-2 px-3 py-2 bg-[#0A0A0A] border border-neutral-800 rounded text-xs font-medium text-neutral-300 cursor-pointer select-none whitespace-nowrap">
            <input
              type="checkbox"
              checked={onlyLowStock}
              onChange={e => setOnlyLowStock(e.target.checked)}
              className="rounded bg-neutral-900 border-neutral-800 text-emerald-500 focus:ring-emerald-500 w-3.5 h-3.5"
            />
            <AlertTriangle className={`w-3.5 h-3.5 ${onlyLowStock ? 'text-amber-400' : 'text-neutral-500'}`} />
            Estoque Baixo
          </label>
        </div>
      </div>

      {/* Main Table / Content */}
      {produtos.length === 0 ? (
        <EmptyState
          type="estoque"
          title="Nenhum produto cadastrado no estoque"
          description="Você ainda não possui produtos cadastrados. Comece adicionando seus itens para poder gerenciar as vendas e acompanhar relatórios."
          actionLabel="Cadastrar Primeiro Produto"
          onAction={() => handleOpenProductModal()}
        />
      ) : filteredProdutos.length === 0 ? (
        <EmptyState
          type="filtros"
          title="Nenhum produto encontrado"
          description="Nenhum item corresponde aos filtros de busca aplicados. Tente limpar os filtros."
          actionLabel="Limpar Filtros"
          onAction={() => {
            setSearchTerm('');
            setSelectedCategoria('todas');
            setOnlyLowStock(false);
          }}
        />
      ) : (
        <div className="bg-[#111111] border border-neutral-800 rounded overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-[#0A0A0A] text-neutral-500 font-semibold uppercase tracking-widest text-[10px] border-b border-neutral-800">
                <tr>
                  <th className="px-4 py-3.5">Cód. Barras</th>
                  <th className="px-4 py-3.5">Produto</th>
                  <th className="px-4 py-3.5">Categoria</th>
                  <th className="px-4 py-3.5 text-right">P. Custo</th>
                  <th className="px-4 py-3.5 text-right">P. Venda</th>
                  <th className="px-4 py-3.5 text-center">Qtd Estoque</th>
                  <th className="px-4 py-3.5 text-center">Validade</th>
                  <th className="px-4 py-3.5 text-right">Ações</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-800/60 text-neutral-300">
                {filteredProdutos.map(prod => {
                  const isLow = prod.quantidade <= prod.estoque_minimo;
                  const isZero = prod.quantidade <= 0;

                  return (
                    <tr
                      key={prod.id}
                      className="hover:bg-neutral-900/50 transition-colors"
                    >
                      <td className="px-4 py-3.5 font-mono text-[11px] text-neutral-500">
                        {prod.codigo_barras}
                      </td>
                      <td className="px-4 py-3.5 font-semibold text-neutral-100">
                        {prod.nome}
                      </td>
                      <td className="px-4 py-3.5">
                        <span className="inline-block px-2.5 py-0.5 text-[10px] font-mono rounded bg-neutral-900 border border-neutral-800 text-neutral-400">
                          {prod.categoria}
                        </span>
                      </td>
                      <td className="px-4 py-3.5 text-right font-mono text-neutral-500">
                        R$ {prod.preco_custo.toFixed(2)}
                      </td>
                      <td className="px-4 py-3.5 text-right font-mono font-bold text-neutral-100">
                        R$ {prod.preco_venda.toFixed(2)}
                      </td>
                      <td className="px-4 py-3.5 text-center">
                        <span
                          className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded text-xs font-mono font-bold ${
                            isZero
                              ? 'bg-rose-950/60 text-rose-400 border border-rose-800/60'
                              : isLow
                              ? 'bg-amber-950/60 text-amber-400 border border-amber-800/60'
                              : 'bg-emerald-950/60 text-emerald-400 border border-emerald-800/60'
                          }`}
                        >
                          {prod.quantidade} {prod.unidade_medida}
                          {isLow && <AlertTriangle className="w-3 h-3 text-amber-400" />}
                        </span>
                      </td>
                      <td className="px-4 py-3.5 text-center font-mono text-neutral-500 text-[11px]">
                        {prod.data_validade
                          ? new Date(prod.data_validade).toLocaleDateString('pt-BR')
                          : '-'}
                      </td>
                      <td className="px-4 py-3.5 text-right">
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            onClick={() => setAdjustingProduto(prod)}
                            title="Ajustar Estoque"
                            className="p-1.5 text-neutral-400 hover:text-emerald-400 hover:bg-neutral-900 rounded transition-colors"
                          >
                            <Sliders className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() => handleOpenProductModal(prod)}
                            title="Editar Produto"
                            className="p-1.5 text-neutral-400 hover:text-blue-400 hover:bg-neutral-900 rounded transition-colors"
                          >
                            <Edit3 className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() => handleDeleteProduct(prod.id, prod.nome)}
                            title="Excluir Produto"
                            className="p-1.5 text-neutral-400 hover:text-rose-400 hover:bg-neutral-900 rounded transition-colors"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Product Create/Edit Modal */}
      {isProductModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-fade-in">
          <div className="bg-[#111111] border border-neutral-800 rounded shadow-2xl w-full max-w-lg overflow-hidden flex flex-col">
            <div className="flex items-center justify-between px-6 py-4 border-b border-neutral-800 bg-[#0A0A0A]">
              <h2 className="text-sm font-serif italic text-white">
                {editingProduto ? 'Editar Produto' : 'Cadastrar Novo Produto'}
              </h2>
              <button
                onClick={() => setIsProductModalOpen(false)}
                className="p-1 text-neutral-500 hover:text-neutral-300"
              >
                &times;
              </button>
            </div>

            <form onSubmit={handleSaveProduct} className="p-6 space-y-4 text-xs overflow-y-auto max-h-[80vh]">
              {/* Barcode & Auto Generator */}
              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="font-medium text-neutral-300">
                    Código de Barras (EAN-13 / SKU)
                  </label>
                  <button
                    type="button"
                    onClick={handleGenerateBarcode}
                    className="text-[11px] text-emerald-400 hover:underline flex items-center gap-1 font-mono"
                  >
                    <Sparkles className="w-3 h-3" /> Gerar Aleatório
                  </button>
                </div>
                <input
                  type="text"
                  required
                  value={formData.codigo_barras}
                  onChange={e => setFormData({ ...formData, codigo_barras: e.target.value })}
                  placeholder="Ex: 7891234567890"
                  className="w-full px-3.5 py-2.5 bg-[#0A0A0A] border border-neutral-800 rounded text-neutral-200 font-mono focus:outline-none focus:border-emerald-500"
                />
              </div>

              {/* Product Name */}
              <div>
                <label className="block font-medium text-neutral-300 mb-1">
                  Nome do Produto
                </label>
                <input
                  type="text"
                  required
                  placeholder="Ex: Arroz Tipo 1 5kg, Leite Integral 1L..."
                  value={formData.nome}
                  onChange={e => setFormData({ ...formData, nome: e.target.value })}
                  className="w-full px-3.5 py-2.5 bg-[#0A0A0A] border border-neutral-800 rounded text-neutral-200 focus:outline-none focus:border-emerald-500"
                />
              </div>

              {/* Category & Unit */}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-medium text-neutral-300 mb-1">
                    Categoria
                  </label>
                  <select
                    value={formData.categoria}
                    onChange={e => setFormData({ ...formData, categoria: e.target.value })}
                    className="w-full px-3 py-2.5 bg-[#0A0A0A] border border-neutral-800 rounded text-neutral-200 focus:outline-none focus:border-emerald-500"
                  >
                    {categorias.map(cat => (
                      <option key={cat.id} value={cat.nome}>
                        {cat.nome}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block font-medium text-neutral-300 mb-1">
                    Unidade de Medida
                  </label>
                  <select
                    value={formData.unidade_medida}
                    onChange={e => setFormData({ ...formData, unidade_medida: e.target.value })}
                    className="w-full px-3 py-2.5 bg-[#0A0A0A] border border-neutral-800 rounded text-neutral-200 focus:outline-none focus:border-emerald-500"
                  >
                    <option value="un">Unidade (un)</option>
                    <option value="kg">Quilograma (kg)</option>
                    <option value="g">Grama (g)</option>
                    <option value="l">Litro (l)</option>
                    <option value="cx">Caixa (cx)</option>
                    <option value="pct">Pacote (pct)</option>
                  </select>
                </div>
              </div>

              {/* Cost Price & Sale Price */}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-medium text-neutral-300 mb-1">
                    Preço de Custo (R$)
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    required
                    value={formData.preco_custo}
                    onChange={e => setFormData({ ...formData, preco_custo: parseFloat(e.target.value) || 0 })}
                    className="w-full px-3.5 py-2.5 bg-[#0A0A0A] border border-neutral-800 rounded text-neutral-200 font-mono focus:outline-none focus:border-emerald-500"
                  />
                </div>

                <div>
                  <label className="block font-medium text-neutral-300 mb-1">
                    Preço de Venda (R$)
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    required
                    value={formData.preco_venda}
                    onChange={e => setFormData({ ...formData, preco_venda: parseFloat(e.target.value) || 0 })}
                    className="w-full px-3.5 py-2.5 bg-[#0A0A0A] border border-neutral-800 rounded text-white font-mono font-bold focus:outline-none focus:border-emerald-500"
                  />
                </div>
              </div>

              {/* Calculated Margin Preview */}
              <div className="p-2.5 bg-neutral-900 border border-neutral-800 rounded text-neutral-400 flex items-center justify-between text-[11px] font-mono">
                <span>Margem de Lucro Estimada:</span>
                <span className="font-bold text-emerald-400">{lucroPercent}%</span>
              </div>

              {/* Quantity & Minimum Stock */}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-medium text-neutral-300 mb-1">
                    Quantidade Inicial ({formData.unidade_medida})
                  </label>
                  <input
                    type="number"
                    step="any"
                    min="0"
                    required
                    value={formData.quantidade}
                    onChange={e => setFormData({ ...formData, quantidade: parseFloat(e.target.value) || 0 })}
                    className="w-full px-3.5 py-2.5 bg-[#0A0A0A] border border-neutral-800 rounded text-white font-mono font-bold focus:outline-none focus:border-emerald-500"
                  />
                </div>

                <div>
                  <label className="block font-medium text-neutral-300 mb-1">
                    Alerta de Estoque Mínimo
                  </label>
                  <input
                    type="number"
                    step="any"
                    min="0"
                    required
                    value={formData.estoque_minimo}
                    onChange={e => setFormData({ ...formData, estoque_minimo: parseFloat(e.target.value) || 0 })}
                    className="w-full px-3.5 py-2.5 bg-[#0A0A0A] border border-neutral-800 rounded text-neutral-200 font-mono focus:outline-none focus:border-emerald-500"
                  />
                </div>
              </div>

              {/* Expiration Date */}
              <div>
                <label className="block font-medium text-neutral-300 mb-1">
                  Data de Validade (Opcional)
                </label>
                <input
                  type="date"
                  value={formData.data_validade}
                  onChange={e => setFormData({ ...formData, data_validade: e.target.value })}
                  className="w-full px-3.5 py-2.5 bg-[#0A0A0A] border border-neutral-800 rounded text-neutral-200 focus:outline-none focus:border-emerald-500"
                />
              </div>

              <div className="pt-3 flex justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setIsProductModalOpen(false)}
                  className="px-4 py-2 bg-neutral-900 border border-neutral-800 text-neutral-300 font-medium rounded hover:bg-neutral-800"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-emerald-600 hover:bg-emerald-500 text-white font-medium rounded shadow-sm"
                >
                  Salvar Produto
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Category Modal */}
      {isCategoryModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-fade-in">
          <div className="bg-[#111111] border border-neutral-800 rounded shadow-2xl w-full max-w-sm overflow-hidden flex flex-col">
            <div className="flex items-center justify-between px-5 py-4 border-b border-neutral-800 bg-[#0A0A0A]">
              <h2 className="text-xs font-serif italic text-white">
                Cadastrar Categoria
              </h2>
              <button
                onClick={() => setIsCategoryModalOpen(false)}
                className="p-1 text-neutral-500 hover:text-neutral-300"
              >
                &times;
              </button>
            </div>

            <form onSubmit={handleSaveCategory} className="p-5 space-y-4 text-xs">
              <div>
                <label className="block font-medium text-neutral-300 mb-1">
                  Nome da Categoria
                </label>
                <input
                  type="text"
                  required
                  placeholder="Ex: Laticínios, Congelados..."
                  value={newCategoryName}
                  onChange={e => setNewCategoryName(e.target.value)}
                  className="w-full px-3.5 py-2.5 bg-[#0A0A0A] border border-neutral-800 rounded text-neutral-200 focus:outline-none focus:border-emerald-500"
                />
              </div>

              <div className="pt-2 flex justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setIsCategoryModalOpen(false)}
                  className="px-4 py-2 bg-neutral-900 border border-neutral-800 text-neutral-300 font-medium rounded"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-emerald-600 hover:bg-emerald-500 text-white font-medium rounded shadow-sm"
                >
                  Salvar
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Stock Movement Modal */}
      <StockMovementModal
        produto={adjustingProduto}
        isOpen={Boolean(adjustingProduto)}
        onClose={() => setAdjustingProduto(null)}
        onSuccess={onDataChanged}
      />
    </div>
  );
};
