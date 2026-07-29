import React, { useState, useEffect } from 'react';
import { Database, CheckCircle2, XCircle, Copy, Check, RefreshCw, AlertCircle, ExternalLink, ShieldCheck } from 'lucide-react';
import { getSavedSupabaseConfig, saveSupabaseConfig, SUPABASE_SQL_SCHEMA, getSupabaseClient } from '../lib/supabaseClient';
import { syncLocalDataToSupabase } from '../services/dataService';

interface SupabaseModalProps {
  isOpen: boolean;
  onClose: () => void;
  onConfigUpdated: () => void;
}

export const SupabaseModal: React.FC<SupabaseModalProps> = ({ isOpen, onClose, onConfigUpdated }) => {
  const [url, setUrl] = useState('');
  const [anonKey, setAnonKey] = useState('');
  const [copied, setCopied] = useState(false);
  const [testing, setTesting] = useState(false);
  const [statusMsg, setStatusMsg] = useState<{ type: 'success' | 'error' | 'info'; text: string } | null>(null);
  const [syncing, setSyncing] = useState(false);

  useEffect(() => {
    if (isOpen) {
      const config = getSavedSupabaseConfig();
      setUrl(config.url || '');
      setAnonKey(config.anonKey || '');
      setStatusMsg(null);
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const handleTestAndSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setTesting(true);
    setStatusMsg({ type: 'info', text: 'Testando conexão com o Supabase...' });

    if (!url.trim() || !anonKey.trim()) {
      saveSupabaseConfig('', '', false);
      setStatusMsg({ type: 'error', text: 'URL ou Chave incorretas. O sistema funcionará no modo de Armazenamento Local.' });
      setTesting(false);
      onConfigUpdated();
      return;
    }

    try {
      saveSupabaseConfig(url.trim(), anonKey.trim(), true);
      const client = getSupabaseClient();

      if (!client) {
        throw new Error('Não foi possível criar o cliente Supabase.');
      }

      // Test query to check if table exists
      const { error } = await client.from('produtos').select('count', { count: 'exact', head: true });

      if (error && error.code === '42P01') {
        // Table does not exist yet
        setStatusMsg({
          type: 'error',
          text: 'Conectado ao Supabase, mas as tabelas ainda não foram criadas! Por favor, copie e execute o código SQL abaixo no Editor SQL do seu Supabase.'
        });
      } else if (error) {
        setStatusMsg({
          type: 'error',
          text: `Erro de conexão do Supabase: ${error.message}`
        });
      } else {
        setStatusMsg({
          type: 'success',
          text: 'Conexão estabelecida com sucesso com o Supabase! Seu banco de dados está pronto.'
        });
      }
    } catch (err: any) {
      setStatusMsg({
        type: 'error',
        text: `Erro ao testar Supabase: ${err.message || 'Verifique as credenciais'}`
      });
    } finally {
      setTesting(false);
      onConfigUpdated();
    }
  };

  const handleCopySQL = () => {
    navigator.clipboard.writeText(SUPABASE_SQL_SCHEMA);
    setCopied(true);
    setTimeout(() => setCopied(false), 3000);
  };

  const handleSyncData = async () => {
    setSyncing(true);
    const res = await syncLocalDataToSupabase();
    setSyncing(false);
    if (res.success) {
      setStatusMsg({ type: 'success', text: res.message });
      onConfigUpdated();
    } else {
      setStatusMsg({ type: 'error', text: res.message });
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-fade-in">
      <div className="bg-[#111111] border border-neutral-800 rounded shadow-2xl w-full max-w-2xl max-h-[90vh] overflow-hidden flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-neutral-800 bg-[#0A0A0A]">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-emerald-950/60 border border-emerald-800 text-emerald-400 rounded">
              <Database className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-sm font-serif italic text-white">
                Conectar ao Supabase
              </h2>
              <p className="text-xs text-neutral-500 mt-0.5">
                Guarde suas vendas e estoque em nuvem com o banco de dados Supabase
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 text-neutral-500 hover:text-neutral-300 rounded"
          >
            &times;
          </button>
        </div>

        {/* Content */}
        <div className="p-6 overflow-y-auto space-y-6 flex-1 text-neutral-300 text-xs">
          {/* Status Message */}
          {statusMsg && (
            <div
              className={`p-4 rounded flex items-start gap-3 border ${
                statusMsg.type === 'success'
                  ? 'bg-emerald-950/50 border-emerald-800 text-emerald-300'
                  : statusMsg.type === 'error'
                  ? 'bg-rose-950/50 border-rose-800 text-rose-300'
                  : 'bg-blue-950/50 border-blue-800 text-blue-300'
              }`}
            >
              {statusMsg.type === 'success' ? (
                <CheckCircle2 className="w-5 h-5 shrink-0 text-emerald-400 mt-0.5" />
              ) : statusMsg.type === 'error' ? (
                <XCircle className="w-5 h-5 shrink-0 text-rose-400 mt-0.5" />
              ) : (
                <AlertCircle className="w-5 h-5 shrink-0 text-blue-400 mt-0.5" />
              )}
              <div className="text-xs leading-relaxed">{statusMsg.text}</div>
            </div>
          )}

          {/* Info Card */}
          <div className="p-4 bg-[#0A0A0A] rounded border border-neutral-800">
            <div className="flex items-center justify-between mb-2">
              <span className="font-mono text-[10px] uppercase tracking-widest text-neutral-500 flex items-center gap-1.5">
                <ShieldCheck className="w-4 h-4 text-emerald-500" /> Como funciona
              </span>
              <a
                href="https://supabase.com"
                target="_blank"
                rel="noreferrer"
                className="text-xs text-emerald-400 hover:underline inline-flex items-center gap-1 font-medium"
              >
                Abrir Supabase <ExternalLink className="w-3 h-3" />
              </a>
            </div>
            <p className="text-xs text-neutral-400 leading-relaxed">
              O sistema está totalmente preparado para se conectar ao Supabase! Quando configurado, todas as vendas, alterações de estoque e produtos criados são sincronizados instantaneamente na nuvem. Se não preencher, o sistema funciona normalmente guardando os dados no navegador.
            </p>
          </div>

          {/* Form */}
          <form onSubmit={handleTestAndSave} className="space-y-4">
            <div>
              <label className="block text-xs font-medium text-neutral-300 mb-1">
                Project URL (URL do Projeto Supabase)
              </label>
              <input
                type="text"
                placeholder="https://xyzxyz.supabase.co"
                value={url}
                onChange={e => setUrl(e.target.value)}
                className="w-full px-3.5 py-2.5 bg-[#0A0A0A] border border-neutral-800 rounded text-xs text-neutral-200 focus:outline-none focus:border-emerald-500"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-neutral-300 mb-1">
                API Key (Anon / Public Key)
              </label>
              <input
                type="password"
                placeholder="eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
                value={anonKey}
                onChange={e => setAnonKey(e.target.value)}
                className="w-full px-3.5 py-2.5 bg-[#0A0A0A] border border-neutral-800 rounded text-xs text-neutral-200 focus:outline-none focus:border-emerald-500"
              />
            </div>

            <div className="flex items-center justify-between pt-2">
              <button
                type="submit"
                disabled={testing}
                className="inline-flex items-center gap-2 px-5 py-2 bg-emerald-600 hover:bg-emerald-500 text-white font-medium text-xs rounded shadow-sm transition-all disabled:opacity-50"
              >
                {testing ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Database className="w-4 h-4" />}
                Salvar & Testar Conexão
              </button>

              {url && anonKey && (
                <button
                  type="button"
                  onClick={handleSyncData}
                  disabled={syncing}
                  className="inline-flex items-center gap-2 px-4 py-2 bg-blue-600 hover:bg-blue-500 text-white font-medium text-xs rounded transition-all disabled:opacity-50"
                >
                  <RefreshCw className={`w-4 h-4 ${syncing ? 'animate-spin' : ''}`} />
                  Sincronizar Dados Locais para Nuvem
                </button>
              )}
            </div>
          </form>

          {/* SQL Schema Script Copy Section */}
          <div className="pt-4 border-t border-neutral-800">
            <div className="flex items-center justify-between mb-2">
              <div className="font-medium text-xs text-neutral-300">
                Script SQL para criar as Tabelas no Supabase:
              </div>
              <button
                onClick={handleCopySQL}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-mono bg-neutral-900 border border-neutral-800 text-neutral-300 rounded hover:bg-neutral-800 transition-colors"
              >
                {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                {copied ? 'Copiado!' : 'Copiar SQL do Banco'}
              </button>
            </div>
            <div className="relative">
              <pre className="p-3 bg-[#0A0A0A] text-neutral-300 font-mono text-[11px] rounded max-h-40 overflow-y-auto border border-neutral-800">
                {SUPABASE_SQL_SCHEMA}
              </pre>
            </div>
            <p className="text-[11px] text-neutral-500 mt-2">
              Basta colar esse código no <strong>SQL Editor</strong> dentro do painel do seu Supabase e clicar em <strong>RUN</strong> para criar todas as tabelas (`produtos`, `vendas`, `itens_venda`, `movimentacoes_estoque`, `categorias`).
            </p>
          </div>
        </div>

        {/* Footer */}
        <div className="px-6 py-4 bg-[#0A0A0A] border-t border-neutral-800 flex justify-end">
          <button
            onClick={onClose}
            className="px-4 py-2 bg-neutral-900 border border-neutral-800 hover:bg-neutral-800 text-neutral-300 font-medium text-xs rounded transition-colors"
          >
            Fechar
          </button>
        </div>
      </div>
    </div>
  );
};
