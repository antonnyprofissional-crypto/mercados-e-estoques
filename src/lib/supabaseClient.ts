import { createClient, SupabaseClient } from '@supabase/supabase-js';
import { SupabaseConfig } from '../types';

const STORAGE_KEY = 'supermercado_supabase_config';

export function getSavedSupabaseConfig(): SupabaseConfig {
  const envUrl = import.meta.env.VITE_SUPABASE_URL || '';
  const envKey = import.meta.env.VITE_SUPABASE_ANON_KEY || '';

  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved) {
      const parsed = JSON.parse(saved);
      return {
        url: parsed.url || envUrl,
        anonKey: parsed.anonKey || envKey,
        conectado: Boolean(parsed.url && parsed.anonKey && parsed.conectado),
      };
    }
  } catch (e) {
    console.error('Erro ao carregar configurações do Supabase:', e);
  }

  return {
    url: envUrl,
    anonKey: envKey,
    conectado: Boolean(envUrl && envKey),
  };
}

export function saveSupabaseConfig(url: string, anonKey: string, conectado: boolean = true) {
  const config: SupabaseConfig = { url, anonKey, conectado };
  localStorage.setItem(STORAGE_KEY, JSON.stringify(config));
  initSupabaseClient(url, anonKey);
  return config;
}

let supabaseInstance: SupabaseClient | null = null;

export function getSupabaseClient(): SupabaseClient | null {
  if (supabaseInstance) return supabaseInstance;

  const config = getSavedSupabaseConfig();
  if (config.url && config.anonKey) {
    supabaseInstance = initSupabaseClient(config.url, config.anonKey);
  }
  return supabaseInstance;
}

export function initSupabaseClient(url: string, anonKey: string): SupabaseClient | null {
  if (!url || !anonKey) {
    supabaseInstance = null;
    return null;
  }
  try {
    supabaseInstance = createClient(url, anonKey);
    return supabaseInstance;
  } catch (e) {
    console.error('Erro ao inicializar cliente do Supabase:', e);
    supabaseInstance = null;
    return null;
  }
}

// SQL Script generator for the user to paste into Supabase SQL Editor
export const SUPABASE_SQL_SCHEMA = `-- SCHEMA DE BANCO DE DADOS PARA SISTEMA DE SUPERMERCADOS
-- Execute este script no SQL Editor do seu projeto Supabase

-- 1. Tabela de Categorias
CREATE TABLE IF NOT EXISTS public.categorias (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  nome TEXT NOT NULL UNIQUE,
  cor TEXT DEFAULT '#3b82f6',
  criado_em TIMESTAMPTZ DEFAULT NOW()
);

-- 2. Tabela de Produtos (Estoque)
CREATE TABLE IF NOT EXISTS public.produtos (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  codigo_barras TEXT NOT NULL UNIQUE,
  nome TEXT NOT NULL,
  categoria TEXT NOT NULL,
  preco_custo NUMERIC(10,2) NOT NULL DEFAULT 0.00,
  preco_venda NUMERIC(10,2) NOT NULL DEFAULT 0.00,
  quantidade NUMERIC(10,3) NOT NULL DEFAULT 0.000,
  estoque_minimo NUMERIC(10,3) NOT NULL DEFAULT 5.000,
  unidade_medida TEXT NOT NULL DEFAULT 'un',
  data_validade DATE,
  criado_em TIMESTAMPTZ DEFAULT NOW(),
  atualizado_em TIMESTAMPTZ DEFAULT NOW()
);

-- 3. Tabela de Vendas
CREATE TABLE IF NOT EXISTS public.vendas (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  numero_comprovante TEXT NOT NULL UNIQUE,
  data_venda TIMESTAMPTZ DEFAULT NOW(),
  subtotal NUMERIC(10,2) NOT NULL,
  desconto NUMERIC(10,2) DEFAULT 0.00,
  total NUMERIC(10,2) NOT NULL,
  forma_pagamento TEXT NOT NULL,
  valor_pago NUMERIC(10,2),
  troco NUMERIC(10,2),
  observacoes TEXT,
  status TEXT DEFAULT 'concluida',
  criado_em TIMESTAMPTZ DEFAULT NOW()
);

-- 4. Tabela de Itens da Venda
CREATE TABLE IF NOT EXISTS public.itens_venda (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  venda_id UUID NOT NULL REFERENCES public.vendas(id) ON DELETE CASCADE,
  produto_id UUID REFERENCES public.produtos(id) ON DELETE SET NULL,
  produto_nome TEXT NOT NULL,
  preco_unitario NUMERIC(10,2) NOT NULL,
  quantidade NUMERIC(10,3) NOT NULL,
  subtotal NUMERIC(10,2) NOT NULL
);

-- 5. Tabela de Movimentações de Estoque
CREATE TABLE IF NOT EXISTS public.movimentacoes_estoque (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  produto_id UUID REFERENCES public.produtos(id) ON DELETE CASCADE,
  produto_nome TEXT NOT NULL,
  tipo TEXT NOT NULL, -- 'entrada', 'saida_venda', 'perda_avaria', 'ajuste_inventario'
  quantidade NUMERIC(10,3) NOT NULL,
  quantidade_anterior NUMERIC(10,3) NOT NULL,
  quantidade_nova NUMERIC(10,3) NOT NULL,
  observacao TEXT,
  data TIMESTAMPTZ DEFAULT NOW()
);

-- Habilitar RLS (Row Level Security) para segurança (Acesso Público Leitura/Escrita)
ALTER TABLE public.categorias ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.produtos ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.vendas ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.itens_venda ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.movimentacoes_estoque ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Acesso público categorias" ON public.categorias FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "Acesso público produtos" ON public.produtos FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "Acesso público vendas" ON public.vendas FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "Acesso público itens_venda" ON public.itens_venda FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "Acesso público movimentacoes_estoque" ON public.movimentacoes_estoque FOR ALL USING (true) WITH CHECK (true);
`;
