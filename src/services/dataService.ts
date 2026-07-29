import { getSupabaseClient, getSavedSupabaseConfig } from '../lib/supabaseClient';
import {
  Produto,
  Venda,
  ItemVenda,
  MovimentacaoEstoque,
  Categoria,
  TipoMovimentacao,
  FormaPagamento
} from '../types';

const STORAGE_KEYS = {
  PRODUTOS: 'supermercado_produtos',
  VENDAS: 'supermercado_vendas',
  MOVIMENTACOES: 'supermercado_movimentacoes',
  CATEGORIAS: 'supermercado_categorias',
};

// Event emitter pattern for real-time reactivity in React hooks
type Listener = () => void;
const listeners: Set<Listener> = new Set();

export function subscribeDataChanges(listener: Listener) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

function notifyListeners() {
  listeners.forEach(fn => fn());
}

// Default initial categories (empty by default except standard supermarket category suggestions if needed, but user creates data)
const DEFAULT_CATEGORIES: Categoria[] = [
  { id: '1', nome: 'Mercearia / Alimentos', cor: '#3b82f6' },
  { id: '2', nome: 'Bebidas', cor: '#06b6d4' },
  { id: '3', nome: 'Hortifruti', cor: '#22c55e' },
  { id: '4', nome: 'Açougue / Frios', cor: '#ef4444' },
  { id: '5', nome: 'Padaria / Confeitaria', cor: '#f59e0b' },
  { id: '6', nome: 'Higiene & Perfumaria', cor: '#8b5cf6' },
  { id: '7', nome: 'Limpeza Doméstica', cor: '#ec4899' },
];

// Helper to check local storage
function getLocal<T>(key: string, defaultValue: T): T {
  try {
    const data = localStorage.getItem(key);
    return data ? JSON.parse(data) : defaultValue;
  } catch (e) {
    console.error(`Erro ao carregar do LocalStorage (${key}):`, e);
    return defaultValue;
  }
}

function setLocal<T>(key: string, value: T): void {
  try {
    localStorage.setItem(key, JSON.stringify(value));
    notifyListeners();
  } catch (e) {
    console.error(`Erro ao salvar no LocalStorage (${key}):`, e);
  }
}

// PRODUTOS (ESTOQUE)
export async function getProdutos(): Promise<Produto[]> {
  const supabase = getSupabaseClient();
  const config = getSavedSupabaseConfig();

  if (supabase && config.conectado) {
    try {
      const { data, error } = await supabase
        .from('produtos')
        .select('*')
        .order('nome', { ascending: true });

      if (!error && data) {
        // Cache to local as fallback
        setLocal(STORAGE_KEYS.PRODUTOS, data);
        return data as Produto[];
      }
    } catch (e) {
      console.warn('Erro ao carregar produtos do Supabase, usando local:', e);
    }
  }

  return getLocal<Produto[]>(STORAGE_KEYS.PRODUTOS, []);
}

export async function addProduto(
  produto: Omit<Produto, 'id' | 'criado_em'>
): Promise<Produto> {
  const now = new Date().toISOString();
  const newId = crypto.randomUUID();

  const novoProduto: Produto = {
    ...produto,
    id: newId,
    criado_em: now,
  };

  const supabase = getSupabaseClient();
  const config = getSavedSupabaseConfig();

  if (supabase && config.conectado) {
    try {
      const { data, error } = await supabase
        .from('produtos')
        .insert([{
          id: novoProduto.id,
          codigo_barras: novoProduto.codigo_barras,
          nome: novoProduto.nome,
          categoria: novoProduto.categoria,
          preco_custo: novoProduto.preco_custo,
          preco_venda: novoProduto.preco_venda,
          quantidade: novoProduto.quantidade,
          estoque_minimo: novoProduto.estoque_minimo,
          unidade_medida: novoProduto.unidade_medida,
          data_validade: novoProduto.data_validade || null,
          criado_em: novoProduto.criado_em
        }])
        .select()
        .single();

      if (error) console.error('Erro ao salvar produto no Supabase:', error);
    } catch (e) {
      console.error('Exceção ao inserir produto no Supabase:', e);
    }
  }

  // Update local storage
  const produtos = getLocal<Produto[]>(STORAGE_KEYS.PRODUTOS, []);
  produtos.unshift(novoProduto);
  setLocal(STORAGE_KEYS.PRODUTOS, produtos);

  // Log initial stock entry if quantity > 0
  if (novoProduto.quantidade > 0) {
    await registrarMovimentacao({
      produto_id: novoProduto.id,
      produto_nome: novoProduto.nome,
      tipo: 'entrada',
      quantidade: novoProduto.quantidade,
      quantidade_anterior: 0,
      quantidade_nova: novoProduto.quantidade,
      observacao: 'Cadastro inicial de produto no estoque'
    });
  }

  return novoProduto;
}

export async function updateProduto(produto: Produto): Promise<Produto> {
  const updatedProduto = {
    ...produto,
    atualizado_em: new Date().toISOString(),
  };

  const supabase = getSupabaseClient();
  const config = getSavedSupabaseConfig();

  if (supabase && config.conectado) {
    try {
      await supabase
        .from('produtos')
        .update({
          codigo_barras: updatedProduto.codigo_barras,
          nome: updatedProduto.nome,
          categoria: updatedProduto.categoria,
          preco_custo: updatedProduto.preco_custo,
          preco_venda: updatedProduto.preco_venda,
          quantidade: updatedProduto.quantidade,
          estoque_minimo: updatedProduto.estoque_minimo,
          unidade_medida: updatedProduto.unidade_medida,
          data_validade: updatedProduto.data_validade || null,
          atualizado_em: updatedProduto.atualizado_em,
        })
        .eq('id', updatedProduto.id);
    } catch (e) {
      console.error('Erro ao atualizar produto no Supabase:', e);
    }
  }

  const produtos = getLocal<Produto[]>(STORAGE_KEYS.PRODUTOS, []);
  const index = produtos.findIndex(p => p.id === produto.id);
  if (index !== -1) {
    produtos[index] = updatedProduto;
    setLocal(STORAGE_KEYS.PRODUTOS, produtos);
  }

  return updatedProduto;
}

export async function deleteProduto(id: string): Promise<boolean> {
  const supabase = getSupabaseClient();
  const config = getSavedSupabaseConfig();

  if (supabase && config.conectado) {
    try {
      await supabase.from('produtos').delete().eq('id', id);
    } catch (e) {
      console.error('Erro ao excluir produto do Supabase:', e);
    }
  }

  const produtos = getLocal<Produto[]>(STORAGE_KEYS.PRODUTOS, []);
  const filtrados = produtos.filter(p => p.id !== id);
  setLocal(STORAGE_KEYS.PRODUTOS, filtrados);
  return true;
}

export async function ajustarEstoque(
  produtoId: string,
  deltaQuantidade: number,
  tipo: TipoMovimentacao,
  observacao?: string
): Promise<Produto | null> {
  const produtos = await getProdutos();
  const produto = produtos.find(p => p.id === produtoId);
  if (!produto) return null;

  const qtdAnterior = Number(produto.quantidade);
  const qtdNova = Math.max(0, qtdAnterior + deltaQuantidade);

  const produtoAtualizado: Produto = {
    ...produto,
    quantidade: qtdNova,
    atualizado_em: new Date().toISOString(),
  };

  await updateProduto(produtoAtualizado);

  await registrarMovimentacao({
    produto_id: produto.id,
    produto_nome: produto.nome,
    tipo,
    quantidade: Math.abs(deltaQuantidade),
    quantidade_anterior: qtdAnterior,
    quantidade_nova: qtdNova,
    observacao: observacao || `Ajuste manual de estoque (${tipo})`,
  });

  return produtoAtualizado;
}

// MOVIMENTAÇÕES DE ESTOQUE
export async function getMovimentacoes(): Promise<MovimentacaoEstoque[]> {
  const supabase = getSupabaseClient();
  const config = getSavedSupabaseConfig();

  if (supabase && config.conectado) {
    try {
      const { data, error } = await supabase
        .from('movimentacoes_estoque')
        .select('*')
        .order('data', { ascending: false });

      if (!error && data) {
        setLocal(STORAGE_KEYS.MOVIMENTACOES, data);
        return data as MovimentacaoEstoque[];
      }
    } catch (e) {
      console.warn('Erro ao buscar movimentações do Supabase:', e);
    }
  }

  return getLocal<MovimentacaoEstoque[]>(STORAGE_KEYS.MOVIMENTACOES, []);
}

export async function registrarMovimentacao(
  mov: Omit<MovimentacaoEstoque, 'id' | 'data'>
): Promise<MovimentacaoEstoque> {
  const novaMovimentacao: MovimentacaoEstoque = {
    ...mov,
    id: crypto.randomUUID(),
    data: new Date().toISOString(),
  };

  const supabase = getSupabaseClient();
  const config = getSavedSupabaseConfig();

  if (supabase && config.conectado) {
    try {
      await supabase.from('movimentacoes_estoque').insert([novaMovimentacao]);
    } catch (e) {
      console.error('Erro ao salvar movimentação no Supabase:', e);
    }
  }

  const lista = getLocal<MovimentacaoEstoque[]>(STORAGE_KEYS.MOVIMENTACOES, []);
  lista.unshift(novaMovimentacao);
  setLocal(STORAGE_KEYS.MOVIMENTACOES, lista);

  return novaMovimentacao;
}

// VENDAS
export async function getVendas(): Promise<Venda[]> {
  const supabase = getSupabaseClient();
  const config = getSavedSupabaseConfig();

  if (supabase && config.conectado) {
    try {
      const { data, error } = await supabase
        .from('vendas')
        .select('*, itens_venda(*)')
        .order('data_venda', { ascending: false });

      if (!error && data) {
        // Map backend structure to local Venda type
        const vendasMapeadas: Venda[] = data.map((v: any) => ({
          id: v.id,
          numero_comprovante: v.numero_comprovante,
          data_venda: v.data_venda,
          subtotal: Number(v.subtotal),
          desconto: Number(v.desconto || 0),
          total: Number(v.total),
          forma_pagamento: v.forma_pagamento as FormaPagamento,
          valor_pago: v.valor_pago ? Number(v.valor_pago) : undefined,
          troco: v.troco ? Number(v.troco) : undefined,
          observacoes: v.observacoes,
          status: v.status || 'concluida',
          itens: (v.itens_venda || []).map((i: any) => ({
            id: i.id,
            venda_id: i.venda_id,
            produto_id: i.produto_id,
            produto_nome: i.produto_nome,
            preco_unitario: Number(i.preco_unitario),
            quantidade: Number(i.quantidade),
            subtotal: Number(i.subtotal)
          }))
        }));

        setLocal(STORAGE_KEYS.VENDAS, vendasMapeadas);
        return vendasMapeadas;
      }
    } catch (e) {
      console.warn('Erro ao carregar vendas do Supabase:', e);
    }
  }

  return getLocal<Venda[]>(STORAGE_KEYS.VENDAS, []);
}

export async function registrarVenda(
  vendaData: {
    itens: Array<{
      produto_id: string;
      produto_nome: string;
      preco_unitario: number;
      quantidade: number;
      subtotal: number;
    }>;
    subtotal: number;
    desconto: number;
    total: number;
    forma_pagamento: FormaPagamento;
    valor_pago?: number;
    troco?: number;
    observacoes?: string;
  }
): Promise<Venda> {
  const now = new Date().toISOString();
  const vendaId = crypto.randomUUID();
  const comprovanteNum = `VD-${Math.floor(100000 + Math.random() * 900000)}`;

  const novaVenda: Venda = {
    id: vendaId,
    numero_comprovante: comprovanteNum,
    data_venda: now,
    itens: vendaData.itens.map(item => ({
      ...item,
      id: crypto.randomUUID(),
      venda_id: vendaId,
    })),
    subtotal: vendaData.subtotal,
    desconto: vendaData.desconto,
    total: vendaData.total,
    forma_pagamento: vendaData.forma_pagamento,
    valor_pago: vendaData.valor_pago,
    troco: vendaData.troco,
    observacoes: vendaData.observacoes,
    status: 'concluida',
  };

  // Deduct inventory items and record movements
  const produtos = await getProdutos();
  for (const item of novaVenda.itens) {
    const prod = produtos.find(p => p.id === item.produto_id);
    if (prod) {
      const qtdAnterior = Number(prod.quantidade);
      const qtdNova = Math.max(0, qtdAnterior - item.quantidade);
      
      await updateProduto({
        ...prod,
        quantidade: qtdNova,
      });

      await registrarMovimentacao({
        produto_id: prod.id,
        produto_nome: prod.nome,
        tipo: 'saida_venda',
        quantidade: item.quantidade,
        quantidade_anterior: qtdAnterior,
        quantidade_nova: qtdNova,
        observacao: `Venda ${comprovanteNum}`,
      });
    }
  }

  const supabase = getSupabaseClient();
  const config = getSavedSupabaseConfig();

  if (supabase && config.conectado) {
    try {
      // 1. Insert Venda header
      const { error: errorVenda } = await supabase.from('vendas').insert([{
        id: novaVenda.id,
        numero_comprovante: novaVenda.numero_comprovante,
        data_venda: novaVenda.data_venda,
        subtotal: novaVenda.subtotal,
        desconto: novaVenda.desconto,
        total: novaVenda.total,
        forma_pagamento: novaVenda.forma_pagamento,
        valor_pago: novaVenda.valor_pago || null,
        troco: novaVenda.troco || null,
        observacoes: novaVenda.observacoes || null,
        status: novaVenda.status
      }]);

      if (!errorVenda) {
        // 2. Insert items
        const itensParaInserir = novaVenda.itens.map(i => ({
          id: i.id,
          venda_id: novaVenda.id,
          produto_id: i.produto_id,
          produto_nome: i.produto_nome,
          preco_unitario: i.preco_unitario,
          quantidade: i.quantidade,
          subtotal: i.subtotal
        }));

        await supabase.from('itens_venda').insert(itensParaInserir);
      } else {
        console.error('Erro ao salvar venda no Supabase:', errorVenda);
      }
    } catch (e) {
      console.error('Exceção ao inserir venda no Supabase:', e);
    }
  }

  // Update Local Storage
  const vendas = getLocal<Venda[]>(STORAGE_KEYS.VENDAS, []);
  vendas.unshift(novaVenda);
  setLocal(STORAGE_KEYS.VENDAS, vendas);

  return novaVenda;
}

export async function cancelarVenda(vendaId: string): Promise<boolean> {
  const vendas = await getVendas();
  const venda = vendas.find(v => v.id === vendaId);

  if (!venda || venda.status === 'cancelada') return false;

  // Revert inventory
  const produtos = await getProdutos();
  for (const item of venda.itens) {
    const prod = produtos.find(p => p.id === item.produto_id);
    if (prod) {
      const qtdAnterior = Number(prod.quantidade);
      const qtdNova = qtdAnterior + item.quantidade;

      await updateProduto({
        ...prod,
        quantidade: qtdNova,
      });

      await registrarMovimentacao({
        produto_id: prod.id,
        produto_nome: prod.nome,
        tipo: 'entrada',
        quantidade: item.quantidade,
        quantidade_anterior: qtdAnterior,
        quantidade_nova: qtdNova,
        observacao: `Estorno de Cancelamento de Venda ${venda.numero_comprovante}`,
      });
    }
  }

  // Mark sale as cancelled
  const vendaAtualizada: Venda = { ...venda, status: 'cancelada' };

  const supabase = getSupabaseClient();
  const config = getSavedSupabaseConfig();

  if (supabase && config.conectado) {
    try {
      await supabase.from('vendas').update({ status: 'cancelada' }).eq('id', vendaId);
    } catch (e) {
      console.error('Erro ao cancelar venda no Supabase:', e);
    }
  }

  const index = vendas.findIndex(v => v.id === vendaId);
  if (index !== -1) {
    vendas[index] = vendaAtualizada;
    setLocal(STORAGE_KEYS.VENDAS, vendas);
  }

  return true;
}

// CATEGORIAS
export async function getCategorias(): Promise<Categoria[]> {
  const supabase = getSupabaseClient();
  const config = getSavedSupabaseConfig();

  if (supabase && config.conectado) {
    try {
      const { data, error } = await supabase.from('categorias').select('*').order('nome');
      if (!error && data && data.length > 0) {
        setLocal(STORAGE_KEYS.CATEGORIAS, data);
        return data as Categoria[];
      }
    } catch (e) {
      console.warn('Erro ao buscar categorias do Supabase:', e);
    }
  }

  return getLocal<Categoria[]>(STORAGE_KEYS.CATEGORIAS, DEFAULT_CATEGORIES);
}

export async function addCategoria(nome: string, cor?: string): Promise<Categoria> {
  const novaCat: Categoria = {
    id: crypto.randomUUID(),
    nome: nome.trim(),
    cor: cor || '#3b82f6',
  };

  const supabase = getSupabaseClient();
  const config = getSavedSupabaseConfig();

  if (supabase && config.conectado) {
    try {
      await supabase.from('categorias').insert([novaCat]);
    } catch (e) {
      console.error('Erro ao adicionar categoria no Supabase:', e);
    }
  }

  const lista = getLocal<Categoria[]>(STORAGE_KEYS.CATEGORIAS, DEFAULT_CATEGORIES);
  lista.push(novaCat);
  setLocal(STORAGE_KEYS.CATEGORIAS, lista);

  return novaCat;
}

// SYNC ALL LOCAL DATA TO SUPABASE (Bulk Upload)
export async function syncLocalDataToSupabase(): Promise<{ success: boolean; message: string }> {
  const supabase = getSupabaseClient();
  if (!supabase) return { success: false, message: 'Cliente Supabase não está configurado.' };

  try {
    const categorias = getLocal<Categoria[]>(STORAGE_KEYS.CATEGORIAS, DEFAULT_CATEGORIES);
    const produtos = getLocal<Produto[]>(STORAGE_KEYS.PRODUTOS, []);
    const vendas = getLocal<Venda[]>(STORAGE_KEYS.VENDAS, []);
    const movs = getLocal<MovimentacaoEstoque[]>(STORAGE_KEYS.MOVIMENTACOES, []);

    // 1. Sync Categorias
    if (categorias.length > 0) {
      await supabase.from('categorias').upsert(categorias, { onConflict: 'nome' });
    }

    // 2. Sync Produtos
    if (produtos.length > 0) {
      const produtosSupabase = produtos.map(p => ({
        id: p.id,
        codigo_barras: p.codigo_barras,
        nome: p.nome,
        categoria: p.categoria,
        preco_custo: p.preco_custo,
        preco_venda: p.preco_venda,
        quantidade: p.quantidade,
        estoque_minimo: p.estoque_minimo,
        unidade_medida: p.unidade_medida,
        data_validade: p.data_validade || null,
        criado_em: p.criado_em,
      }));
      await supabase.from('produtos').upsert(produtosSupabase, { onConflict: 'id' });
    }

    // 3. Sync Vendas
    if (vendas.length > 0) {
      for (const v of vendas) {
        await supabase.from('vendas').upsert({
          id: v.id,
          numero_comprovante: v.numero_comprovante,
          data_venda: v.data_venda,
          subtotal: v.subtotal,
          desconto: v.desconto,
          total: v.total,
          forma_pagamento: v.forma_pagamento,
          valor_pago: v.valor_pago || null,
          troco: v.troco || null,
          observacoes: v.observacoes || null,
          status: v.status
        }, { onConflict: 'id' });

        if (v.itens && v.itens.length > 0) {
          const itensSupabase = v.itens.map(i => ({
            id: i.id,
            venda_id: v.id,
            produto_id: i.produto_id,
            produto_nome: i.produto_nome,
            preco_unitario: i.preco_unitario,
            quantidade: i.quantidade,
            subtotal: i.subtotal
          }));
          await supabase.from('itens_venda').upsert(itensSupabase, { onConflict: 'id' });
        }
      }
    }

    // 4. Sync Movimentacoes
    if (movs.length > 0) {
      await supabase.from('movimentacoes_estoque').upsert(movs, { onConflict: 'id' });
    }

    notifyListeners();
    return { success: true, message: 'Dados sincronizados com sucesso para o Supabase!' };
  } catch (e: any) {
    console.error('Erro na sincronização:', e);
    return { success: false, message: `Erro ao sincronizar: ${e.message || e}` };
  }
}

// EXPORT / IMPORT BACKUP
export function exportarDadosJSON() {
  const payload = {
    dataExportacao: new Date().toISOString(),
    produtos: getLocal(STORAGE_KEYS.PRODUTOS, []),
    vendas: getLocal(STORAGE_KEYS.VENDAS, []),
    movimentacoes: getLocal(STORAGE_KEYS.MOVIMENTACOES, []),
    categorias: getLocal(STORAGE_KEYS.CATEGORIAS, DEFAULT_CATEGORIES),
  };

  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `backup_supermercado_${new Date().toISOString().slice(0, 10)}.json`;
  a.click();
  URL.revokeObjectURL(url);
}

export async function limparTodosOsDados() {
  localStorage.removeItem(STORAGE_KEYS.PRODUTOS);
  localStorage.removeItem(STORAGE_KEYS.VENDAS);
  localStorage.removeItem(STORAGE_KEYS.MOVIMENTACOES);
  localStorage.removeItem(STORAGE_KEYS.CATEGORIAS);

  const supabase = getSupabaseClient();
  const config = getSavedSupabaseConfig();
  if (supabase && config.conectado) {
    try {
      await supabase.from('itens_venda').delete().neq('id', '00000000-0000-0000-0000-000000000000');
      await supabase.from('vendas').delete().neq('id', '00000000-0000-0000-0000-000000000000');
      await supabase.from('movimentacoes_estoque').delete().neq('id', '00000000-0000-0000-0000-000000000000');
      await supabase.from('produtos').delete().neq('id', '00000000-0000-0000-0000-000000000000');
    } catch (e) {
      console.error('Erro ao limpar Supabase:', e);
    }
  }

  notifyListeners();
}
