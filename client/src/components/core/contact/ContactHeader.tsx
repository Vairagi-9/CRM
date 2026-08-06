import React, { useRef, useEffect, useMemo, useState } from 'react';
import Button from '../../common/Button';
import Input from '../../common/Input';
import Tabs from '../../common/Tabs';
import { Search, MoreVertical } from 'lucide-react';
import { debounce } from 'lodash';
import { createPortal } from 'react-dom';

export interface HeaderActionConfig {
    key: string;
    label: string;
    icon: React.ReactNode;
    onClick: () => void;
    variant?: 'primary' | 'outline' | 'secondary' | 'danger';
    disabled?: boolean;
    show?: boolean;
    className?: string;
}

export interface HeaderTabConfig {
    key: string;
    label: string;
    icon?: React.ReactNode;
}

export interface ContactsHeaderProps {
    search?: string;
    onSearchChange?: (v: string) => void;
    placeholder?: string;
    actions: HeaderActionConfig[];
    recordTabs?: HeaderTabConfig[];
    selectedRecordTab?: string;
    onRecordTabChange?: (key: string) => void;
    sourceTabs?: HeaderTabConfig[];
    selectedSourceTab?: string;
    onSourceTabChange?: (key: string) => void;
    viewTabs?: HeaderTabConfig[];
    selectedViewTab?: string;
    onViewTabChange?: (key: string) => void;
    className?: string;
}

const ContactsHeader: React.FC<ContactsHeaderProps> = ({
    search,
    onSearchChange,
    placeholder = 'Search...',
    actions,
    recordTabs,
    selectedRecordTab,
    onRecordTabChange,
    sourceTabs,
    selectedSourceTab,
    onSourceTabChange,
    viewTabs,
    selectedViewTab,
    onViewTabChange,
    className = '',
}) => {
    const [showMobileMenu, setShowMobileMenu] = useState(false);
    const searchInputRef = useRef<HTMLInputElement>(null);
    const mobileMenuRef = useRef<HTMLDivElement>(null);
    const menuButtonRef = useRef<HTMLButtonElement>(null);

    useEffect(() => {
        if (search !== undefined && searchInputRef.current && searchInputRef.current.value !== search) {
            searchInputRef.current.value = search;
        }
    }, [search]);

    // Debounced search handler — identical to CommonToolbar (300ms)
    const debouncedSearch = useMemo(
        () =>
            debounce((value: string) => {
                if (onSearchChange) {
                    onSearchChange(value);
                }
            }, 300),
        [onSearchChange],
    );

    const handleSearchChange = (value: string) => {
        debouncedSearch(value);
    };

    // Close mobile menu when clicking outside — identical to CommonToolbar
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

    // Identical split logic as CommonToolbar
    const visibleActions = actions.filter((a) => a.show !== false);
    const primaryActions = visibleActions.filter(
        (a) => a.variant === 'primary' || a.key === 'add',
    );
    const otherActions = visibleActions.filter(
        (a) => a.variant !== 'primary' && a.key !== 'add',
    );

    const handleActionClick = (action: HeaderActionConfig) => {
        action.onClick();
        setShowMobileMenu(false);
    };

    return (
        <div
            className={`w-full shrink-0 py-1 ${className}`}
        >
            <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between md:gap-4">

                {/* Search Bar */}
                {onSearchChange && (
                    <div className="flex-1 w-full sm:max-w-md lg:max-w-lg">
                        <div className="relative">
                            <Input
                                ref={searchInputRef}
                                placeholder={placeholder}
                                defaultValue={search || ''}
                                onChange={(e) => handleSearchChange(e.target.value)}
                                startIcon={<Search className="w-4 h-4 z-[1]" />}
                                className="h-10 rounded-xl"
                            />
                        </div>
                    </div>
                )}

                <div className="flex flex-nowrap items-center md:gap-2 gap-[2.5rem] overflow-x-auto md:overflow-visible md:flex-shrink-0">
                    <div className="hidden md:flex items-center gap-2">
                        {otherActions.map((action) => (
                            <Button
                                key={action.key}
                                variant={action.variant || 'outline'}
                                size="sm"
                                onClick={action.onClick}
                                disabled={action.disabled}
                                className={`gap-2 rounded-lg px-3 text-[13px] ${action.className ?? ""}`}
                            >
                                {action.icon}
                                <span>{action.label}</span>
                            </Button>
                        ))}
                    </div>

                    {recordTabs && recordTabs.length > 0 && (
                        <Tabs
                            tabs={recordTabs}
                            selected={selectedRecordTab || recordTabs[0].key}
                            onChange={onRecordTabChange || (() => { })}
                            className="w-full sm:w-auto"
                        />
                    )}

                    {sourceTabs && sourceTabs.length > 0 && (
                        <Tabs
                            tabs={sourceTabs}
                            selected={selectedSourceTab || sourceTabs[0].key}
                            onChange={onSourceTabChange || (() => { })}
                            className="w-full sm:w-auto"
                        />
                    )}

                    {viewTabs && viewTabs.length > 0 && (
                        <Tabs
                            tabs={viewTabs}
                            selected={selectedViewTab || viewTabs[0].key}
                            onChange={onViewTabChange || (() => { })}
                            className="w-full sm:w-auto"
                        />
                    )}

                    {/* Desktop primary action (hide on mobile) */}
                    {primaryActions.length > 0 && (
                        <div className="hidden md:block">
                            <Button
                                variant={primaryActions[0].variant || 'primary'}
                                size="sm"
                                onClick={primaryActions[0].onClick}
                                disabled={primaryActions[0].disabled}
                                className="gap-2 rounded-lg px-3 text-[13px]"
                            >
                                {primaryActions[0].icon}
                                <span>{primaryActions[0].label}</span>
                            </Button>
                        </div>
                    )}

                    {/* Mobile menu button */}
                    {(otherActions.length > 0 || primaryActions.length > 0) && (
                        <>
                            <button
                                ref={menuButtonRef}
                                onClick={() => setShowMobileMenu(!showMobileMenu)}
                                className="md:hidden btn-icon-sm relative"
                                aria-label="More options"
                            >
                                <MoreVertical className="w-5 h-5 text-neutral-600 dark:text-neutral-400" />
                            </button>

                            {showMobileMenu &&
                                createPortal(
                                    <div
                                        className="fixed inset-0 z-[100] md:hidden"
                                        onClick={() => setShowMobileMenu(false)}
                                    >
                                        <div
                                            ref={mobileMenuRef}
                                            className="absolute top-52 sm:top-52 right-6 sm:right-6 bg-white dark:bg-neutral-800 rounded-xl shadow-2xl border border-neutral-200 dark:border-neutral-700 p-2 min-w-[180px] sm:min-w-[200px] z-[101]"
                                            onClick={(e) => e.stopPropagation()}
                                        >
                                            {/* Actions in menu (include Add on mobile) */}
                                            {primaryActions.map((action) => (
                                                <button
                                                    key={action.key}
                                                    onClick={() => handleActionClick(action)}
                                                    disabled={action.disabled}
                                                    className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors ${action.variant === 'danger'
                                                            ? 'text-red-600 hover:bg-red-50'
                                                            : 'text-neutral-700 hover:bg-neutral-100'
                                                        } disabled:opacity-50 disabled:cursor-not-allowed dark:text-neutral-200`}
                                                >
                                                    <span className="text-base">{action.icon}</span>
                                                    <span>{action.label}</span>
                                                </button>
                                            ))}
                                            {otherActions.map((action) => (
                                                <button
                                                    key={action.key}
                                                    onClick={() => handleActionClick(action)}
                                                    disabled={action.disabled}
                                                    className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors ${action.variant === 'danger'
                                                            ? 'text-red-600 hover:bg-red-50'
                                                            : 'text-neutral-700 hover:bg-neutral-100'
                                                        } disabled:opacity-50 disabled:cursor-not-allowed dark:text-neutral-200`}
                                                >
                                                    <span className="text-base">{action.icon}</span>
                                                    <span>{action.label}</span>
                                                </button>
                                            ))}
                                        </div>
                                    </div>,
                                    document.body,
                                )}
                        </>
                    )}
                </div>
            </div>
        </div>
    );
};

export default ContactsHeader;
