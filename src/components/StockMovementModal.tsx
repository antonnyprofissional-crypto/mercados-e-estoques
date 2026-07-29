import React, { useState } from 'react';
import { ArrowUpRight, ArrowDownRight, RefreshCw, AlertTriangle, Check } from 'lucide-react';
import { Produto, TipoMovimentacao } from '../types';
import { ajustarEstoque } from '../services/dataService';

interface StockMovementModalProps {
  produto: Produto | null;
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
}

export const StockMovementModal: React.FC<StockMovementModalProps> = ({
  produto,
  isOpen,
  onClose,
  onSuccess,
}) => {
  if (!isOpen || !produto) return null;

  const [tipo, setTipo] = useState<TipoMovimentacao>('entrada');
  const [quantidade, setQuantidade] = useState<number>(1);
  const [observacao, setObservacao] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (quantidade <= 0) return;

    setLoading(true);
    const isEntrada = tipo === 'entrada';
    const delta = isEntrada ? quantidade : -quantidade;

    await ajustarEstoque(produto.id, delta, tipo, observacao);
    setLoading(false);
    onSuccess();
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-fade-in">
      <div className="bg-[#111111] border border-neutral-800 rounded shadow-2xl w-full max-w-md overflow-hidden flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-neutral-800 bg-[#0A0A0A]">
          <div>
            <h2 className="text-sm font-serif italic text-white">
              Ajuste Manual de Estoque
            </h2>
            <p className="text-xs text-neutral-500 truncate max-w-xs mt-0.5 font-mono">
              {produto.nome} ({produto.unidade_medida})
            </p>
          </div>
          <button
            onClick={onClose}
            className="p-1 text-neutral-500 hover:text-neutral-300"
          >
            &times;
          </button>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="p-6 space-y-4 text-xs">
          {/* Current Quantity Badge */}
          <div className="p-3 bg-[#0A0A0A] border border-neutral-800 rounded flex items-center justify-between">
            <span className="text-neutral-400 font-medium">Estoque Atual:</span>
            <span className="font-mono font-bold text-sm text-white">
              {produto.quantidade} {produto.unidade_medida}
            </span>
          </div>

          {/* Type Selector */}
          <div>
            <label className="block text-neutral-300 font-medium mb-2">
              Tipo de Movimentação
            </label>
            <div className="grid grid-cols-3 gap-2">
              <button
                type="button"
                onClick={() => setTipo('entrada')}
                className={`p-2.5 rounded border flex flex-col items-center justify-center gap-1 font-medium transition-all ${
                  tipo === 'entrada'
                    ? 'bg-emerald-950/60 border-emerald-600 text-emerald-400'
                    : 'border-neutral-800 bg-[#0A0A0A] text-neutral-400 hover:text-neutral-200'
                }`}
              >
                <ArrowUpRight className="w-4 h-4 text-emerald-400" />
                <span>Entrada</span>
              </button>

              <button
                type="button"
                onClick={() => setTipo('perda_avaria')}
                className={`p-2.5 rounded border flex flex-col items-center justify-center gap-1 font-medium transition-all ${
                  tipo === 'perda_avaria'
                    ? 'bg-rose-950/60 border-rose-600 text-rose-400'
                    : 'border-neutral-800 bg-[#0A0A0A] text-neutral-400 hover:text-neutral-200'
                }`}
              >
                <ArrowDownRight className="w-4 h-4 text-rose-400" />
                <span>Perda / Avaria</span>
              </button>

              <button
                type="button"
                onClick={() => setTipo('ajuste_inventario')}
                className={`p-2.5 rounded border flex flex-col items-center justify-center gap-1 font-medium transition-all ${
                  tipo === 'ajuste_inventario'
                    ? 'bg-blue-950/60 border-blue-600 text-blue-400'
                    : 'border-neutral-800 bg-[#0A0A0A] text-neutral-400 hover:text-neutral-200'
                }`}
              >
                <RefreshCw className="w-4 h-4 text-blue-400" />
                <span>Ajuste</span>
              </button>
            </div>
          </div>

          {/* Quantity Input */}
          <div>
            <label className="block text-neutral-300 font-medium mb-1">
              Quantidade ({produto.unidade_medida})
            </label>
            <input
              type="number"
              step="any"
              min="0.001"
              required
              value={quantidade}
              onChange={e => setQuantidade(parseFloat(e.target.value) || 0)}
              className="w-full px-3.5 py-2.5 bg-[#0A0A0A] border border-neutral-800 rounded text-white font-mono font-bold text-sm focus:outline-none focus:border-emerald-500"
            />
          </div>

          {/* Observation */}
          <div>
            <label className="block text-neutral-300 font-medium mb-1">
              Motivo / Observação
            </label>
            <input
              type="text"
              placeholder="Ex: Compra com nota #123, Validade vencida, etc."
              value={observacao}
              onChange={e => setObservacao(e.target.value)}
              className="w-full px-3.5 py-2 bg-[#0A0A0A] border border-neutral-800 rounded text-neutral-200 focus:outline-none focus:border-emerald-500"
            />
          </div>

          {/* Result preview */}
          <div className="p-3 bg-[#0A0A0A] border border-neutral-800 rounded text-neutral-400 flex items-center justify-between">
            <span>Novo Estoque Previsto:</span>
            <span className="font-mono font-bold text-white">
              {tipo === 'entrada'
                ? produto.quantidade + quantidade
                : Math.max(0, produto.quantidade - quantidade)}{' '}
              {produto.unidade_medida}
            </span>
          </div>

          {/* Submit */}
          <div className="pt-2 flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 bg-neutral-900 border border-neutral-800 text-neutral-300 font-medium rounded hover:bg-neutral-800"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={loading || quantidade <= 0}
              className="inline-flex items-center gap-2 px-5 py-2 bg-emerald-600 hover:bg-emerald-500 text-white font-medium rounded shadow-sm disabled:opacity-50 transition-all"
            >
              {loading ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Check className="w-4 h-4" />}
              Confirmar Ajuste
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
