import React from 'react';
import { PackageX, ShoppingBag, BarChart3, PlusCircle, Database } from 'lucide-react';

interface EmptyStateProps {
  type: 'estoque' | 'vendas' | 'dashboard' | 'filtros';
  title: string;
  description: string;
  actionLabel?: string;
  onAction?: () => void;
  secondaryActionLabel?: string;
  onSecondaryAction?: () => void;
}

export const EmptyState: React.FC<EmptyStateProps> = ({
  type,
  title,
  description,
  actionLabel,
  onAction,
  secondaryActionLabel,
  onSecondaryAction,
}) => {
  const getIcon = () => {
    switch (type) {
      case 'estoque':
        return <PackageX className="w-10 h-10 text-neutral-500" />;
      case 'vendas':
        return <ShoppingBag className="w-10 h-10 text-neutral-500" />;
      case 'dashboard':
        return <BarChart3 className="w-10 h-10 text-neutral-500" />;
      default:
        return <Database className="w-10 h-10 text-neutral-500" />;
    }
  };

  return (
    <div className="flex flex-col items-center justify-center p-8 md:p-12 text-center bg-[#111111] border border-dashed border-neutral-800 rounded my-4">
      <div className="p-3 bg-[#0A0A0A] rounded border border-neutral-800 mb-4">
        {getIcon()}
      </div>
      <h3 className="text-base font-serif italic text-white mb-1">
        {title}
      </h3>
      <p className="text-xs text-neutral-500 max-w-md mb-6 leading-relaxed">
        {description}
      </p>
      
      <div className="flex flex-wrap items-center justify-center gap-3">
        {actionLabel && onAction && (
          <button
            onClick={onAction}
            className="inline-flex items-center gap-2 px-4 py-2 bg-emerald-600 hover:bg-emerald-500 text-white font-medium text-xs rounded transition-all shadow-sm active:scale-95"
          >
            <PlusCircle className="w-4 h-4" />
            {actionLabel}
          </button>
        )}

        {secondaryActionLabel && onSecondaryAction && (
          <button
            onClick={onSecondaryAction}
            className="inline-flex items-center gap-2 px-4 py-2 bg-neutral-900 border border-neutral-800 text-neutral-300 font-medium text-xs rounded hover:bg-neutral-800 transition-all active:scale-95"
          >
            {secondaryActionLabel}
          </button>
        )}
      </div>
    </div>
  );
};
