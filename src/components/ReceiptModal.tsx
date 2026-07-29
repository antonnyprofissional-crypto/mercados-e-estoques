import React from 'react';
import { Printer, CheckCircle, ShoppingBag, X } from 'lucide-react';
import { Venda } from '../types';

interface ReceiptModalProps {
  venda: Venda | null;
  isOpen: boolean;
  onClose: () => void;
}

export const ReceiptModal: React.FC<ReceiptModalProps> = ({ venda, isOpen, onClose }) => {
  if (!isOpen || !venda) return null;

  const handlePrint = () => {
    window.print();
  };

  const getFormaPagamentoLabel = (fp: string) => {
    switch (fp) {
      case 'dinheiro': return 'Dinheiro';
      case 'cartao_credito': return 'Cartão de Crédito';
      case 'cartao_debito': return 'Cartão de Débito';
      case 'pix': return 'PIX';
      case 'vale_alimentacao': return 'Vale Alimentação';
      default: return fp;
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-fade-in print:p-0 print:bg-white print:static">
      <div className="bg-[#111111] border border-neutral-800 rounded shadow-2xl w-full max-w-md overflow-hidden flex flex-col print:shadow-none print:border-none print:max-w-full">
        {/* Modal Header Actions */}
        <div className="flex items-center justify-between px-5 py-3 border-b border-neutral-800 bg-[#0A0A0A] print:hidden">
          <div className="flex items-center gap-2 text-emerald-400 font-medium text-xs">
            <CheckCircle className="w-4 h-4" />
            Venda Concluída com Sucesso
          </div>
          <button
            onClick={onClose}
            className="p-1.5 text-neutral-500 hover:text-neutral-300 rounded"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Receipt Printable Area */}
        <div className="p-6 overflow-y-auto space-y-4 font-mono text-xs text-neutral-300 print:text-black">
          {/* Header Store */}
          <div className="text-center border-b border-dashed border-neutral-800 pb-3">
            <div className="font-bold text-sm uppercase tracking-wide flex items-center justify-center gap-1.5 mb-1 text-white print:text-black">
              <ShoppingBag className="w-4 h-4 text-emerald-400 print:hidden" />
              SUPERMERCADO PDV
            </div>
            <p className="text-[11px] text-neutral-500 print:text-slate-700">COMPROVANTE NÃO FISCAL DE VENDA</p>
            <p className="text-[11px] text-neutral-500 print:text-slate-700 mt-1">
              Data: {new Date(venda.data_venda).toLocaleString('pt-BR')}
            </p>
            <p className="font-bold mt-1 text-white print:text-black">
              Nº {venda.numero_comprovante}
            </p>
          </div>

          {/* Items List */}
          <div className="space-y-2">
            <div className="grid grid-cols-12 text-[10px] font-bold text-neutral-500 uppercase border-b border-neutral-800 pb-1">
              <span className="col-span-6">Item</span>
              <span className="col-span-2 text-center">Qtd</span>
              <span className="col-span-2 text-right">Unit</span>
              <span className="col-span-2 text-right">Total</span>
            </div>

            {venda.itens.map((item, idx) => (
              <div key={idx} className="grid grid-cols-12 items-center text-[11px] py-1 border-b border-neutral-800/60">
                <span className="col-span-6 truncate font-sans font-medium pr-1 text-neutral-200">
                  {item.produto_nome}
                </span>
                <span className="col-span-2 text-center font-semibold text-neutral-200">
                  {item.quantidade}
                </span>
                <span className="col-span-2 text-right text-neutral-400">
                  R$ {item.preco_unitario.toFixed(2)}
                </span>
                <span className="col-span-2 text-right font-bold text-white">
                  R$ {item.subtotal.toFixed(2)}
                </span>
              </div>
            ))}
          </div>

          {/* Totals Section */}
          <div className="pt-2 space-y-1.5 border-t border-dashed border-neutral-800 text-xs">
            <div className="flex justify-between text-neutral-400">
              <span>Subtotal:</span>
              <span>R$ {venda.subtotal.toFixed(2)}</span>
            </div>
            {venda.desconto > 0 && (
              <div className="flex justify-between text-emerald-400 font-semibold">
                <span>Desconto:</span>
                <span>- R$ {venda.desconto.toFixed(2)}</span>
              </div>
            )}
            <div className="flex justify-between font-bold text-sm text-white pt-1 border-t border-neutral-800">
              <span>TOTAL PAGO:</span>
              <span>R$ {venda.total.toFixed(2)}</span>
            </div>

            {/* Payment Details */}
            <div className="pt-2 text-[11px] space-y-1 text-neutral-400">
              <div className="flex justify-between">
                <span>Forma de Pagamento:</span>
                <span className="font-medium text-neutral-200">
                  {getFormaPagamentoLabel(venda.forma_pagamento)}
                </span>
              </div>
              {venda.valor_pago !== undefined && (
                <div className="flex justify-between">
                  <span>Valor Recebido:</span>
                  <span>R$ {venda.valor_pago.toFixed(2)}</span>
                </div>
              )}
              {venda.troco !== undefined && venda.troco > 0 && (
                <div className="flex justify-between font-bold text-amber-400">
                  <span>Troco:</span>
                  <span>R$ {venda.troco.toFixed(2)}</span>
                </div>
              )}
            </div>
          </div>

          {/* Footer Note */}
          <div className="text-center text-[10px] text-neutral-500 pt-3 border-t border-neutral-800">
            Obrigado pela preferência e volte sempre!
          </div>
        </div>

        {/* Buttons Footer */}
        <div className="p-4 bg-[#0A0A0A] border-t border-neutral-800 flex items-center justify-between gap-3 print:hidden">
          <button
            onClick={onClose}
            className="px-4 py-2 bg-neutral-900 border border-neutral-800 hover:bg-neutral-800 text-neutral-300 font-medium text-xs rounded transition-colors"
          >
            Fechar
          </button>
          <button
            onClick={handlePrint}
            className="inline-flex items-center gap-2 px-4 py-2 bg-emerald-600 hover:bg-emerald-500 text-white font-medium text-xs rounded shadow-sm transition-all"
          >
            <Printer className="w-4 h-4" />
            Imprimir Comprovante
          </button>
        </div>
      </div>
    </div>
  );
};
