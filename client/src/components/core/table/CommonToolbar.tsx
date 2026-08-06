import React, { useState, useRef, useEffect, useMemo } from 'react';
import Button from '../../common/Button';
import Input from '../../common/Input';
import { Search, MoreVertical } from 'lucide-react';
import Tabs from '../../common/Tabs';
import { debounce } from 'lodash';
import { createPortal } from 'react-dom';

export interface ToolbarActionConfig {
  key: string;
  label: string;
  icon: React.ReactNode;
  onClick: () => void;
  variant?: 'primary' | 'outline' | 'secondary' | 'danger';
  disabled?: boolean;
  show?: boolean;
}

export interface ToolbarTabConfig {
  key: string;
  label: string;
  icon?: React.ReactNode;
}

export interface CommonToolbarProps {
  search?: string;
  onSearchChange?: (v: string) => void;
  placeholder?: string;
  actions: ToolbarActionConfig[];
  className?: string;
  tabs?: ToolbarTabConfig[];
  selectedTab?: string;
  onTabChange?: (key: string) => void;
}

const CommonToolbar: React.FC<CommonToolbarProps> = ({
  search,
  onSearchChange,
  placeholder = 'Search...',
  actions,
  className = '',
  tabs,
  selectedTab,
  onTabChange,
}) => {
  const [localSearch, setLocalSearch] = useState(search || '');
  const [showMobileMenu, setShowMobileMenu] = useState(false);
  const mobileMenuRef = useRef<HTMLDivElement>(null);
  const menuButtonRef = useRef<HTMLButtonElement>(null);
  const prevSearchRef = useRef<string | undefined>(search);

  // Sync local search with prop when it changes externally
  useEffect(() => {
    if (search !== undefined && search !== prevSearchRef.current) {
      prevSearchRef.current = search;
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setLocalSearch(search);
    }
  }, [search]);

  // Debounced search handler
  const debouncedSearch = useMemo(
    () => debounce((value: string) => {
      if (onSearchChange) {
        onSearchChange(value);
      }
    }, 300),
    [onSearchChange]
  );

  // Handle search input change
  const handleSearchChange = (value: string) => {
    setLocalSearch(value);
    debouncedSearch(value);
  };

  // Close mobile menu when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (
        mobileMenuRef.current &&
        !mobileMenuRef.current.contains(event.target as Node) &&
        menuButtonRef.current &&
        !menuButtonRef.current.contains(event.target as Node)
      ) {
        setShowMobileMenu(false);
      }
    };

    if (showMobileMenu) {
      document.addEventListener('mousedown', handleClickOutside);
      return () => {
        document.removeEventListener('mousedown', handleClickOutside);
      };
    }
  }, [showMobileMenu]);

  const visibleActions = actions.filter(a => a.show !== false);
  const primaryActions = visibleActions.filter(a => a.variant === 'primary' || a.key === 'add');
  const otherActions = visibleActions.filter(a => a.variant !== 'primary' && a.key !== 'add');

  const handleActionClick = (action: ToolbarActionConfig) => {
    action.onClick();
    setShowMobileMenu(false);
  };

  return (
    <div className={`w-full ${className}`}>
      <div className="flex flex-row sm:items-center sm:justify-between gap-3 md:gap-4">
        {/* Search Bar - Full width on mobile, flex on desktop */}
        {onSearchChange && (
          <div className="flex-1 w-full sm:max-w-md lg:max-w-lg">
            <div className="relative">
              <Input
                className="rounded-lg"
                placeholder={placeholder}
                value={localSearch}
                onChange={(e) => handleSearchChange(e.target.value)}
                startIcon={<Search className="w-4 h-4 z-[1]" />}
              />
            </div>
          </div>
        )}

        {/* Actions - Desktop: show all, Mobile: show primary + menu */}
        <div className="flex items-center gap-2 flex-shrink-0">
          {/* Primary action (Add) - Always visible */}
          {primaryActions.length > 0 && (
            <Button
              variant={primaryActions[0].variant || 'primary'}
              size="sm"
              onClick={primaryActions[0].onClick}
              disabled={primaryActions[0].disabled}
              className="gap-2 px-[14px] py-[11px] lg:py-[9px]"
            >
              {primaryActions[0].icon}
              <span className="hidden lg:inline">{primaryActions[0].label}</span>
            </Button>
          )}

          {/* Other actions - Desktop: show all, Mobile: hide */}
          <div className="hidden md:flex items-center gap-2">
            {otherActions.map(action => (
              <Button
                key={action.key}
                variant={action.variant || 'outline'}
                size="sm"
                onClick={action.onClick}
                disabled={action.disabled}
                className="gap-2 px-[14px] py-[11px] lg:py-[9px]"
              >
                {action.icon}
                <span className="hidden lg:inline">{action.label}</span>
              </Button>
            ))}
          </div>

          {/* Mobile menu button - Only show on mobile */}
          {(otherActions.length > 0 || tabs) && (
            <>
              <button
                ref={menuButtonRef}
                onClick={() => setShowMobileMenu(!showMobileMenu)}
                className="md:hidden btn-icon-sm relative"
                aria-label="More options"
              >
                <MoreVertical className="w-5 h-5 text-neutral-600 dark:text-neutral-400" />
              </button>

              {/* Mobile menu popup */}
              {showMobileMenu && createPortal(
                <div className="fixed inset-0 z-[100] md:hidden" onClick={() => setShowMobileMenu(false)}>
                  <div
                    ref={mobileMenuRef}
                    className="absolute top-52 sm:top-52 right-6 sm:right-6 bg-white dark:bg-neutral-950 rounded-xl shadow-2xl border border-neutral-200 dark:border-neutral-800 p-2 min-w-[180px] sm:min-w-[200px] z-[101]"
                    onClick={(e) => e.stopPropagation()}
                  >
                    {/* Other actions in menu */}
                    {otherActions.map(action => (
                      <button
                        key={action.key}
                        onClick={() => handleActionClick(action)}
                        disabled={action.disabled}
                        className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors ${
                          action.variant === 'danger'
                            ? 'text-red-600 hover:bg-red-50 dark:text-red-400 dark:hover:bg-red-950/40'
                            : 'text-neutral-700 hover:bg-neutral-100 dark:text-neutral-200 dark:hover:bg-neutral-900'
                        } disabled:opacity-50 disabled:cursor-not-allowed`}
                      >
                        <span className="text-base">{action.icon}</span>
                        <span>{action.label}</span>
                      </button>
                    ))}
                    
                    {/* Tabs in menu if present */}
                    {tabs && tabs.length > 0 && (
                      <>
                        {otherActions.length > 0 && (
                          <div className="my-2 border-t border-neutral-200 dark:border-neutral-700" />
                        )}
                        {tabs.map(tab => (
                          <button
                            key={tab.key}
                            onClick={() => {
                              if (onTabChange) {
                                onTabChange(tab.key);
                              }
                              setShowMobileMenu(false);
                            }}
                            className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors ${
                              selectedTab === tab.key
                                ? 'bg-brand-50 text-brand-700 dark:bg-brand-500/10 dark:text-brand-300'
                                : 'text-neutral-700 hover:bg-neutral-100 dark:text-neutral-200 dark:hover:bg-neutral-900'
                            }`}
                          >
                            {tab.icon && <span className="text-base">{tab.icon}</span>}
                            <span>{tab.label}</span>
                          </button>
                        ))}
                      </>
                    )}
                  </div>
                </div>,
                document.body
              )}
            </>
          )}

          {/* Tabs - Desktop only */}
          {tabs && tabs.length > 0 && (
            <div className="hidden md:block">
              <Tabs
                tabs={tabs}
                selected={selectedTab || ''}
                onChange={onTabChange || (() => {})}
                iconOnly={false}
              />
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default CommonToolbar;
