export interface Produto {
  id: string;
  codigo_barras: string;
  nome: string;
  categoria: string;
  preco_custo: number;
  preco_venda: number;
  quantidade: number;
  estoque_minimo: number;
  unidade_medida: string; // 'un', 'kg', 'g', 'l', 'cx', 'pct'
  data_validade?: string | null;
  criado_em: string;
  atualizado_em?: string;
}

export interface ItemVenda {
  id: string;
  venda_id?: string;
  produto_id: string;
  produto_nome: string;
  preco_unitario: number;
  quantidade: number;
  subtotal: number;
}

export type FormaPagamento = 'dinheiro' | 'cartao_credito' | 'cartao_debito' | 'pix' | 'vale_alimentacao';

export interface Venda {
  id: string;
  numero_comprovante: string;
  data_venda: string;
  itens: ItemVenda[];
  subtotal: number;
  desconto: number;
  total: number;
  forma_pagamento: FormaPagamento;
  valor_pago?: number;
  troco?: number;
  observacoes?: string;
  status: 'concluida' | 'cancelada';
}

export type TipoMovimentacao = 'entrada' | 'saida_venda' | 'perda_avaria' | 'ajuste_inventario';

export interface MovimentacaoEstoque {
  id: string;
  produto_id: string;
  produto_nome: string;
  tipo: TipoMovimentacao;
  quantidade: number;
  quantidade_anterior: number;
  quantidade_nova: number;
  observacao?: string;
  data: string;
}

export interface SupabaseConfig {
  url: string;
  anonKey: string;
  conectado: boolean;
}

export interface Categoria {
  id: string;
  nome: string;
  cor?: string;
}

export interface RelatorioFiltro {
  periodo: 'hoje' | '7dias' | '30dias' | 'mes' | 'todos' | 'personalizado';
  dataInicio?: string;
  dataFim?: string;
  categoriaId?: string;
}
