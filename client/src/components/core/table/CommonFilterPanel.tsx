import React, { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { X, Filter, Search, Calendar, RefreshCw, Save, Trash2 } from 'lucide-react';
import Input from '../../common/Input';
import Button from '../../common/Button';
import AsyncSelect from '../../common/AsyncSelect';

const formatDateInputValue = (value: Date) => {
  const yyyy = value.getFullYear();
  const mm = String(value.getMonth() + 1).padStart(2, '0');
  const dd = String(value.getDate()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd}`;
};

export const TODAY_INPUT_DATE = formatDateInputValue(new Date());

export interface FilterFieldOption {
  value: string;
  label: string;
}

export interface FilterFieldConfig {
  key: string;
  label: string;
  type?: 'text' | 'number' | 'date' | 'boolean' | 'select';
  placeholder?: string;
  options?: FilterFieldOption[];
  asyncLoadOptions?: (inputValue: string) => Promise<FilterFieldOption[]>;
  useAsyncSelect?: boolean;
  min?: string | ((filters: FilterValues) => string | undefined);
  max?: string | ((filters: FilterValues) => string | undefined);
  disabled?: boolean | ((filters: FilterValues) => boolean);
}

export type FilterValues = Record<string, string>;

type CommonFilterPanelProps = {
  open: boolean;
  onClose: () => void;
  filterFields: FilterFieldConfig[];
  filters: FilterValues;
  onFiltersChange: (filters: FilterValues) => void;
  onApplyFilters: (filters: FilterValues) => void;
  onClearFilters: () => void;
  title?: string;
  entityKey: string;
  defaultFilters?: FilterValues;
  className?: string;
  hideSaved?: boolean;
  customContent?: React.ReactNode;
};

const getFiltersKey = (entity: string) => `${entity}TableFilters`;

const CommonFilterPanel: React.FC<CommonFilterPanelProps> = ({
  open,
  onClose,
  filterFields,
  filters,
  onFiltersChange,
  onApplyFilters,
  onClearFilters,
  title = 'Advanced Filters',
  entityKey,
  defaultFilters = {},
  className = '',
  hideSaved = false,
  customContent,
}) => {
  const [localFilters, setLocalFilters] = useState<FilterValues>(filters);
  const [activeTab, setActiveTab] = useState<'filters' | 'saved'>('filters');
  const [savedFilters, setSavedFilters] = useState<Array<{ name: string; filters: FilterValues }>>([]);
  const [newFilterName, setNewFilterName] = useState('');
  const [asyncSelectedOptions, setAsyncSelectedOptions] = useState<Record<string, FilterFieldOption | null>>({});

  useEffect(() => {
    setLocalFilters(filters);
  }, [filters]);

  useEffect(() => {
    const loadSelectedLabels = async () => {
      const updates: Record<string, FilterFieldOption> = {};

      await Promise.all(
        filterFields.map(async (field) => {
          if (!field.asyncLoadOptions) return;
          const value = localFilters[field.key];
          if (!value || asyncSelectedOptions[field.key]?.value === value) return;
          try {
            const options = await field.asyncLoadOptions(value);
            const match = options.find((option) => option.value === value);
            if (match) updates[field.key] = match;
          } catch {
            // ignore errors while resolving selected labels
          }
        }),
      );

      if (Object.keys(updates).length > 0) {
        setAsyncSelectedOptions((prev) => ({ ...prev, ...updates }));
      }
    };

    loadSelectedLabels();
  }, [filterFields, localFilters, asyncSelectedOptions]);

  // Load saved filters from localStorage
  useEffect(() => {
    if (open) {
      const saved = localStorage.getItem(`${getFiltersKey(entityKey)}_saved`);
      if (saved) {
        try {
          setSavedFilters(JSON.parse(saved));
        } catch (error) {
          console.error('Error loading saved filters:', error);
        }
      }
    }
  }, [open, entityKey]);

  const handleFilterChange = (key: string, value: string) => {
    const newFilters = { ...localFilters, [key]: value };
    setLocalFilters(newFilters);
  };

  const handleApply = () => {
    onFiltersChange(localFilters);
    onApplyFilters(localFilters);
    onClose();
  };

  const handleClear = () => {
    setLocalFilters(defaultFilters);
    onFiltersChange(defaultFilters);
    onClearFilters();
  };

  const handleSaveFilter = () => {
    if (!newFilterName.trim()) return;
    
    const newSavedFilters = [
      ...savedFilters,
      { name: newFilterName.trim(), filters: localFilters }
    ];
    setSavedFilters(newSavedFilters);
    localStorage.setItem(`${getFiltersKey(entityKey)}_saved`, JSON.stringify(newSavedFilters));
    setNewFilterName('');
  };

  const handleLoadFilter = (savedFilter: FilterValues) => {
    setLocalFilters(savedFilter);
    onFiltersChange(savedFilter);
  };

  const handleDeleteFilter = (index: number) => {
    const newSavedFilters = savedFilters.filter((_, i) => i !== index);
    setSavedFilters(newSavedFilters);
    localStorage.setItem(`${getFiltersKey(entityKey)}_saved`, JSON.stringify(newSavedFilters));
  };

  const getFieldIcon = (type?: string) => {
    switch (type) {
      case 'date':
        return <Calendar className="w-4 h-4" />;
      case 'number':
        return <Search className="w-4 h-4" />;
      default:
        return <Search className="w-4 h-4" />;
    }
  };

  const getFieldType = (type?: string) => {
    switch (type) {
      case 'date':
        return 'date';
      case 'number':
        return 'number';
      default:
        return 'text';
    }
  };

  const getFieldPlaceholder = (type?: string, label?: string) => {
    switch (type) {
      case 'date':
        return 'Select date...';
      case 'number':
        return `Enter ${label?.toLowerCase()}...`;
      case 'select':
        return `Select ${label?.toLowerCase()}...`;
      default:
        return `Search ${label?.toLowerCase()}...`;
    }
  };

  const renderField = (field: FilterFieldConfig) => {
    const value = localFilters[field.key] ?? '';
    const resolvedMin = typeof field.min === 'function' ? field.min(localFilters) : field.min;
    const resolvedMax = typeof field.max === 'function' ? field.max(localFilters) : field.max;
    const resolvedDisabled = typeof field.disabled === 'function' ? field.disabled(localFilters) : !!field.disabled;
    const shouldUseAsyncSelect =
      Boolean(field.asyncLoadOptions) ||
      Boolean(field.useAsyncSelect && field.type === 'select' && field.options?.length);

    if (shouldUseAsyncSelect) {
      const staticOptions = field.options ?? [];
      const resolvedSelectedOption = staticOptions.find((option) => option.value === value);
      const selectedOption = value
        ? resolvedSelectedOption ??
          asyncSelectedOptions[field.key] ??
          { value, label: value }
        : staticOptions.find((option) => option.value === '') ?? null;
      const loadOptions = field.asyncLoadOptions ?? (async (inputValue: string) => {
        const query = inputValue.trim().toLowerCase();
        if (!query) {
          return staticOptions;
        }

        return staticOptions.filter((option) => {
          const label = String(option.label ?? '').toLowerCase();
          const optionValue = String(option.value ?? '').toLowerCase();
          return label.includes(query) || optionValue.includes(query);
        });
      });

      return (
        <AsyncSelect
          loadOptions={loadOptions}
          value={selectedOption}
          placeholder={field.placeholder || getFieldPlaceholder('select', field.label)}
          isClearable
          defaultOptions
          isDisabled={resolvedDisabled}
          onChange={(selected) => {
            if (Array.isArray(selected)) {
              const option = selected[0] as FilterFieldOption | undefined;
              handleFilterChange(field.key, option?.value ?? '');
              setAsyncSelectedOptions((prev) => ({ ...prev, [field.key]: option ?? null }));
              return;
            } 

            const option = selected as FilterFieldOption | null;
            handleFilterChange(field.key, option?.value ?? '');
            setAsyncSelectedOptions((prev) => ({ ...prev, [field.key]: option }));
          }}
        />
      );
    }

    if (field.type === 'select' && field.options) {
      return (
        <select
          value={value}
          onChange={(e) => handleFilterChange(field.key, e.target.value)}
          disabled={resolvedDisabled}
          className={`input px-3 py-2 ${resolvedDisabled ? 'opacity-50 cursor-not-allowed' : ''}`}
        >
          {field.options.map((opt) => (
            <option key={opt.value} value={opt.value}>
              {opt.label}
            </option>
          ))}
        </select>
      );
    }
    return (
      <Input
        type={getFieldType(field.type)}
        placeholder={getFieldPlaceholder(field.type, field.label)}
        value={value}
        onChange={(e) => handleFilterChange(field.key, e.target.value)}
        className={`w-full ${resolvedDisabled ? 'opacity-50 cursor-not-allowed' : ''}`}
        disabled={resolvedDisabled}
        min={field.type === 'date' ? resolvedMin : undefined}
        max={field.type === 'date' ? resolvedMax : undefined}
      />
    );
  };

  if (!open) return null;

  const panelContent = (
    <>
      <div
        className="fixed inset-0 bg-black/20 dark:bg-black/60 backdrop-blur-sm z-[100] transition-opacity duration-200"
        onClick={onClose}
        aria-hidden
      />
      {/* Outer wrapper: fixed only (no glass) so position is never overridden by glass-morphism-card */}
      <div
        className={`fixed top-0 right-0 h-full w-[min(24rem,100vw)] max-w-full z-[101] flex flex-col ${className}`}
        role="dialog"
        aria-labelledby="filter-panel-title"
      >
        <div className="h-full w-full flex flex-col shadow-2xl border-l border-neutral-200 dark:border-neutral-600 bg-white/90 dark:bg-neutral-900/95 backdrop-blur-md overflow-hidden">
        {/* Header */}
        <div className="shrink-0 flex items-center justify-between px-5 py-4 border-b border-neutral-200 dark:border-neutral-600 bg-white dark:bg-neutral-900">
          <div className="flex items-center gap-3 min-w-0">
            <div className="shrink-0 p-2 rounded-xl bg-brand-50">
              <Filter className="w-5 h-5 text-brand-600" />
            </div>
            <div className="min-w-0">
              <h2 id="filter-panel-title" className="font-semibold text-base text-neutral-900 dark:text-neutral-100 truncate">
                {title}
              </h2>
              <p className="text-xs text-neutral-500 dark:text-neutral-400 mt-0.5">
                {filterFields?.length || 0} options
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="shrink-0 p-2 rounded-xl text-neutral-500 hover:text-neutral-700 dark:hover:text-neutral-300 hover:bg-neutral-100 dark:hover:bg-neutral-700 transition-colors"
            aria-label="Close filters"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Tabs */}
        {!hideSaved && (
        <div className="shrink-0 flex border-b border-neutral-200 dark:border-neutral-600 bg-neutral-100 dark:bg-neutral-900">
          <button
            type="button"
            onClick={() => setActiveTab('filters')}
                className={`flex-1 flex items-center justify-center gap-2 px-4 py-3 text-sm font-medium transition-colors rounded-t-lg ${
              activeTab === 'filters'
                ? 'text-brand-600 bg-white shadow-sm border-b-2 border-brand-600 -mb-px'
                : 'text-neutral-600 dark:text-neutral-400 hover:text-neutral-900 dark:hover:text-neutral-100'
            }`}
          >
            <Filter className="w-4 h-4" />
            Filters
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('saved')}
                className={`flex-1 flex items-center justify-center gap-2 px-4 py-3 text-sm font-medium transition-colors rounded-t-lg ${
              activeTab === 'saved'
                ? 'text-brand-600 bg-white shadow-sm border-b-2 border-brand-600 -mb-px'
                : 'text-neutral-600 dark:text-neutral-400 hover:text-neutral-900 dark:hover:text-neutral-100'
            }`}
          >
            <Save className="w-4 h-4" />
            Saved ({savedFilters.length})
          </button>
        </div>
        )}

        {/* Content */}
        <div className="flex-1 flex flex-col min-h-0 overflow-hidden">
          {(hideSaved || activeTab === 'filters') ? (
            <>
              <div className="flex-1 overflow-y-auto px-5 py-4 space-y-4 custom-scrollbar">
                {customContent ? (
                  customContent
                ) : filterFields?.length > 0 ? (
                  <div className="space-y-4">
                    <p className="text-xs font-medium text-neutral-500 dark:text-neutral-400 uppercase tracking-wider">
                      Filter by
                    </p>
                    {filterFields.map((field) => (
                      <div key={field.key} className="space-y-1.5">
                        <label className="flex items-center gap-2 text-sm font-medium text-neutral-700 dark:text-neutral-300">
                          {getFieldIcon(field.type)}
                          {field.label}
                        </label>
                        {renderField(field)}
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="flex flex-col items-center justify-center py-12 text-center px-4">
                    <Filter className="w-12 h-12 text-neutral-300 dark:text-neutral-600 mb-3" />
                    <h3 className="text-base font-medium text-neutral-900 dark:text-neutral-100 mb-1">
                      No filters available
                    </h3>
                    <p className="text-sm text-neutral-500 dark:text-neutral-400">
                      Filter fields will appear when configured
                    </p>
                  </div>
                )}
              </div>
              {!customContent && filterFields?.length > 0 && !hideSaved && (
                <div className="shrink-0 px-5 py-4 border-t border-neutral-200 dark:border-neutral-600 bg-neutral-100 dark:bg-neutral-900">
                  <p className="text-xs font-medium text-neutral-500 dark:text-neutral-400 mb-2">Save current filters</p>
                  <div className="flex gap-2">
                    <Input
                      type="text"
                      placeholder="Filter name..."
                      value={newFilterName}
                      onChange={(e) => setNewFilterName(e.target.value)}
                      className="flex-1"
                    />
                    <Button
                      onClick={handleSaveFilter}
                      disabled={!newFilterName.trim()}
                      variant="outline"
                      size="sm"
                      className="shrink-0"
                    >
                      <Save className="w-4 h-4" />
                    </Button>
                  </div>
                </div>
              )}
            </>
          ) : (
            <div className="flex-1 overflow-y-auto px-5 py-4 custom-scrollbar">
              {savedFilters.length > 0 ? (
                <div className="space-y-3">
                  <p className="text-xs font-medium text-neutral-500 dark:text-neutral-400 uppercase tracking-wider mb-3">
                    Saved filters
                  </p>
                  {savedFilters.map((savedFilter, index) => (
                    <div
                      key={index}
                      className="p-4 rounded-xl border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-900 hover:border-brand-500 transition-colors"
                    >
                      <div className="flex items-start justify-between gap-2 mb-2">
                        <h4 className="font-medium text-neutral-900 dark:text-neutral-100 truncate">
                          {savedFilter.name}
                        </h4>
                        <button
                          type="button"
                          onClick={() => handleDeleteFilter(index)}
                          className="shrink-0 p-1.5 rounded-lg text-neutral-400 hover:text-error-500 hover:bg-error-500/10 transition-colors"
                          aria-label="Delete saved filter"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                      <p className="text-xs text-neutral-500 dark:text-neutral-400 mb-3 line-clamp-2">
                        {Object.entries(savedFilter.filters)
                          // eslint-disable-next-line @typescript-eslint/no-unused-vars
                          .filter(([_, value]) => value)
                          .map(([key, value]) => `${key}: ${value}`)
                          .join(', ') || 'No active filters'}
                      </p>
                      <Button
                        onClick={() => handleLoadFilter(savedFilter.filters)}
                        variant="outline"
                        size="sm"
                        className="w-full gap-2"
                      >
                        <RefreshCw className="w-4 h-4" />
                        Load
                      </Button>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="flex flex-col items-center justify-center py-12 text-center px-4">
                  <Save className="w-12 h-12 text-neutral-300 dark:text-neutral-600 mb-3" />
                  <h3 className="text-base font-medium text-neutral-900 dark:text-neutral-100 mb-1">
                    No saved filters
                  </h3>
                  <p className="text-sm text-neutral-500 dark:text-neutral-400">
                    Save current filters to use them later
                  </p>
                </div>
              )}
            </div>
          )}

          {/* Footer actions */}
          <div className="shrink-0 flex gap-3 px-5 py-4 border-t border-neutral-200 dark:border-neutral-600 bg-white dark:bg-neutral-800/50">
            <Button onClick={handleClear} variant="outline" className="flex-1 gap-2">
              <RefreshCw className="w-4 h-4" />
              Clear
            </Button>
            <Button onClick={handleApply} className="flex-1 gap-2">
              <Filter className="w-4 h-4" />
              Apply
            </Button>
          </div>
        </div>
        </div>
      </div>
    </>
  );

  return createPortal(panelContent, document.body);
};

export default CommonFilterPanel; 
