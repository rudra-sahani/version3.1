import React, { useState, useEffect } from 'react';
import { Search, Sparkles, Command, ArrowRight, Lock } from 'lucide-react';
import { Modal } from './ui/Modal.tsx';
import { NAVIGATION_REGISTRY, NAVIGATION_SECTIONS, NavigationItem, getNavItemVisibility } from '../config/navigation.ts';
import { UserRole } from '../../shared/types/common.js';
import { useToast } from './ui/Toast.tsx';

export interface CommandMenuProps {
  isOpen: boolean;
  onClose: () => void;
  onNavigate: (route: string) => void;
  userRole: UserRole;
}

export const CommandMenu: React.FC<CommandMenuProps> = ({
  isOpen,
  onClose,
  onNavigate,
  userRole
}) => {
  const [query, setQuery] = useState('');
  const { addToast } = useToast();

  useEffect(() => {
    if (isOpen) setQuery('');
  }, [isOpen]);

  const handleSelectItem = (item: NavigationItem) => {
    const visibility = getNavItemVisibility(item, userRole);
    if (visibility === 'DISABLED') {
      addToast({
        type: 'warning',
        title: 'Restricted Module',
        description: `Access requires ${item.requiredRoleLabel || 'higher privileges'}.`
      });
    } else {
      onNavigate(item.route);
      onClose();
    }
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} maxWidth="xl">
      <div className="space-y-4">
        {/* Search Header Input */}
        <div className="relative flex items-center">
          <Search className="w-5 h-5 text-[#51E2F5] absolute left-3.5 pointer-events-none" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search modules, evidence, settings, or personnel... (e.g. Analytics, Bias)"
            autoFocus
            className="w-full bg-[#131F33]/90 border border-[#51E2F5]/40 rounded-xl pl-11 pr-12 py-3 text-sm text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-[#51E2F5] transition-all font-sans shadow-inner"
          />
          <div className="absolute right-3 flex items-center gap-1 text-[10px] font-mono text-slate-400 bg-[#0E1626] px-2 py-1 rounded border border-[#A28089]/30">
            <span>Esc</span>
          </div>
        </div>

        {/* Grouped Results List */}
        <div className="space-y-4 max-h-96 overflow-y-auto pr-1 custom-scrollbar">
          {NAVIGATION_SECTIONS.map((section) => {
            const sectionItems = section.items.filter((item) => {
              const isVisible = getNavItemVisibility(item, userRole) !== 'HIDDEN';
              const matches =
                item.title.toLowerCase().includes(query.toLowerCase()) ||
                item.description?.toLowerCase().includes(query.toLowerCase()) ||
                item.id.toLowerCase().includes(query.toLowerCase());
              return isVisible && matches;
            });

            if (sectionItems.length === 0) return null;

            return (
              <div key={section.id} className="space-y-1.5">
                <div className="text-[10px] font-mono font-bold uppercase tracking-wider text-[#A28089] px-2">
                  {section.title}
                </div>
                <div className="space-y-1">
                  {sectionItems.map((item) => {
                    const IconComponent = item.icon;
                    const isDisabled = getNavItemVisibility(item, userRole) === 'DISABLED';

                    return (
                      <button
                        key={item.id}
                        onClick={() => handleSelectItem(item)}
                        className="w-full flex items-center justify-between p-2.5 rounded-xl bg-[#131F33]/50 hover:bg-[#182842] border border-[#A28089]/15 hover:border-[#51E2F5]/40 transition-all text-left group focus-ring"
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <div className="w-8 h-8 rounded-lg bg-[#0E1626] border border-[#A28089]/20 flex items-center justify-center text-[#51E2F5] group-hover:border-[#51E2F5]/50 shrink-0">
                            <IconComponent className="w-4 h-4" />
                          </div>
                          <div className="min-w-0">
                            <div className="text-xs font-bold text-white font-display flex items-center gap-2">
                              <span className="truncate">{item.title}</span>
                              {item.badge && <span className={item.badge.className}>{item.badge.text}</span>}
                              {isDisabled && <Lock className="w-3 h-3 text-amber-400" />}
                            </div>
                            {item.description && (
                              <p className="text-[11px] text-slate-300 font-normal truncate max-w-md">
                                {item.description}
                              </p>
                            )}
                          </div>
                        </div>

                        <ArrowRight className="w-4 h-4 text-slate-500 group-hover:text-[#51E2F5] group-hover:translate-x-0.5 transition-all shrink-0 ml-2" />
                      </button>
                    );
                  })}
                </div>
              </div>
            );
          })}

          {NAVIGATION_REGISTRY.every((item) => {
            const matches =
              item.title.toLowerCase().includes(query.toLowerCase()) ||
              item.description?.toLowerCase().includes(query.toLowerCase()) ||
              item.id.toLowerCase().includes(query.toLowerCase());
            return !matches;
          }) && (
            <div className="p-8 text-center space-y-2">
              <Sparkles className="w-6 h-6 text-slate-500 mx-auto" />
              <p className="text-xs text-slate-400">No navigation items matching "{query}"</p>
            </div>
          )}
        </div>

        {/* Footer Hint */}
        <div className="pt-2 border-t border-[#A28089]/20 flex items-center justify-between text-[11px] text-slate-400 font-mono">
          <div className="flex items-center gap-2">
            <Command className="w-3.5 h-3.5 text-[#51E2F5]" />
            <span>VeriReview Command Palette</span>
          </div>
          <span>Use Enter to select, Esc to close</span>
        </div>
      </div>
    </Modal>
  );
};

