import React from "react";
import { X } from "lucide-react";

// ─── Shared types & base component ──────────────────────────────────────────

type HealthRow = { key: string; value: string; enabled: boolean };

const ConfigBuilder: React.FC<{
  rows: { key: string; defaultValue: string }[];
  onChange: (val: Record<string, unknown>) => void;
  initialConfig?: Record<string, unknown>;
}> = ({ rows: rowDefs, onChange, initialConfig = {} }) => {
  // If initialConfig has data (edit mode), only enable rows whose key exists in it.
  // If empty (create mode), enable all rows by default.
  const hasInitialData = Object.keys(initialConfig).length > 0;

  const [rows, setRows] = React.useState<HealthRow[]>(() =>
    rowDefs.map((r) => ({
      key: r.key,
      value:
        initialConfig[r.key] !== undefined
          ? String(initialConfig[r.key])
          : r.defaultValue,
      enabled: hasInitialData ? initialConfig[r.key] !== undefined : true,
    })),
  );

  // Populate extraRows from keys in initialConfig that are NOT in rowDefs (custom keys)
  const knownKeys = React.useMemo(() => new Set(rowDefs.map((r) => r.key)), [rowDefs]);

  const [extraRows, setExtraRows] = React.useState<
    { key: string; value: string }[]
  >(() =>
    hasInitialData
      ? Object.entries(initialConfig)
          .filter(([k]) => !knownKeys.has(k))
          .map(([k, v]) => ({ key: k, value: String(v) }))
      : [],
  );

  // Re-sync when initialConfig loads asynchronously (edit mode fetch completes after mount)
  const prevInitialRef = React.useRef(initialConfig);
  React.useEffect(() => {
    const prev = prevInitialRef.current;
    const prevStr = JSON.stringify(prev);
    const nextStr = JSON.stringify(initialConfig);
    if (prevStr !== nextStr && Object.keys(initialConfig).length > 0) {
      const hasData = Object.keys(initialConfig).length > 0;
      setRows(
        rowDefs.map((r) => ({
          key: r.key,
          value:
            initialConfig[r.key] !== undefined
              ? String(initialConfig[r.key])
              : r.defaultValue,
          enabled: hasData ? initialConfig[r.key] !== undefined : true,
        })),
      );
      setExtraRows(
        Object.entries(initialConfig)
          .filter(([k]) => !knownKeys.has(k))
          .map(([k, v]) => ({ key: k, value: String(v) })),
      );
      prevInitialRef.current = initialConfig;
    }
  }, [initialConfig, rowDefs, knownKeys]);

  const deriveAndPush = (
    fixedRows: HealthRow[],
    extras: { key: string; value: string }[],
  ) => {
    const result: Record<string, unknown> = {};
    fixedRows.forEach((r) => {
      if (r.enabled) result[r.key] = r.value;
    });
    extras.forEach((r) => {
      if (r.key.trim()) result[r.key.trim()] = r.value;
    });
    onChange(result);
  };

  const handleToggle = (idx: number) => {
    const updated = rows.map((r, i) =>
      i === idx ? { ...r, enabled: !r.enabled } : r,
    );
    setRows(updated);
    deriveAndPush(updated, extraRows);
  };

  const handleValueChange = (idx: number, val: string) => {
    const updated = rows.map((r, i) =>
      i === idx ? { ...r, value: val } : r,
    );
    setRows(updated);
    deriveAndPush(updated, extraRows);
  };

  const handleAddExtra = () => {
    setExtraRows((prev) => [...prev, { key: "", value: "" }]);
  };

  const handleExtraKeyChange = (idx: number, val: string) => {
    const updated = extraRows.map((r, i) =>
      i === idx ? { ...r, key: val } : r,
    );
    setExtraRows(updated);
    deriveAndPush(rows, updated);
  };

  const handleExtraValueChange = (idx: number, val: string) => {
    const updated = extraRows.map((r, i) =>
      i === idx ? { ...r, value: val } : r,
    );
    setExtraRows(updated);
    deriveAndPush(rows, updated);
  };

  const handleRemoveExtra = (idx: number) => {
    const updated = extraRows.filter((_, i) => i !== idx);
    setExtraRows(updated);
    deriveAndPush(rows, updated);
  };

  const previewJson: Record<string, unknown> = {};
  rows.forEach((r) => {
    if (r.enabled) previewJson[r.key] = r.value;
  });
  extraRows.forEach((r) => {
    if (r.key.trim()) previewJson[r.key.trim()] = r.value;
  });

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
      {/* Left: fixed rows + extra rows + Add button */}
      <div className="space-y-2">
        {/* Fixed rows */}
        {rows.map((row, idx) => (
          <div
            key={row.key}
            className={`flex items-center gap-3 p-3 rounded-lg border transition-colors min-w-0 ${
              row.enabled
                ? "border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-800"
                : "border-neutral-100 dark:border-neutral-800 bg-neutral-50 dark:bg-neutral-900 opacity-50"
            }`}
          >
            <input
              type="checkbox"
              checked={row.enabled}
              onChange={() => handleToggle(idx)}
              className="w-4 h-4 rounded border-neutral-300 accent-brand-600 focus:ring-brand-600 shrink-0 cursor-pointer"
            />
            <span
              className={`text-sm font-mono font-semibold w-28 shrink-0 truncate ${
                row.enabled
                  ? "text-neutral-700 dark:text-neutral-200"
                  : "text-neutral-400 dark:text-neutral-600"
              }`}
              title={row.key}
            >
              {row.key}
            </span>
            <span className="text-neutral-300 dark:text-neutral-600 text-xs select-none">
              :
            </span>
            <input
              type="text"
              value={row.value}
              disabled={!row.enabled}
              onChange={(e) => handleValueChange(idx, e.target.value)}
              className={`flex-1 h-8 px-2 rounded-md border text-sm outline-none focus:ring-2 focus:ring-brand-600 focus:border-brand-500 transition-colors min-w-0 ${
                row.enabled
                  ? "border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-900 text-neutral-900 dark:text-neutral-100"
                  : "border-transparent bg-transparent text-neutral-400 dark:text-neutral-600 cursor-not-allowed"
              }`}
            />
          </div>
        ))}

        {/* Extra custom rows */}
        {extraRows.map((row, idx) => (
          <div
            key={idx}
            className="flex items-center gap-2 p-3 rounded-lg border border-dashed border-neutral-300 dark:border-neutral-600 bg-white dark:bg-neutral-800"
          >
            <input
              type="text"
              value={row.key}
              onChange={(e) => handleExtraKeyChange(idx, e.target.value)}
              placeholder="Key"
              className="w-24 h-8 px-2 rounded-md border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-900 text-neutral-900 dark:text-neutral-100 text-sm font-mono outline-none focus:ring-2 focus:ring-brand-600 focus:border-brand-500"
            />
            <span className="text-neutral-300 dark:text-neutral-600 text-xs select-none">
              :
            </span>
            <input
              type="text"
              value={row.value}
              onChange={(e) => handleExtraValueChange(idx, e.target.value)}
              placeholder="Value"
              className="flex-1 h-8 px-2 rounded-md border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-900 text-neutral-900 dark:text-neutral-100 text-sm outline-none focus:ring-2 focus:ring-brand-600 focus:border-brand-500"
            />
            <button
              type="button"
              onClick={() => handleRemoveExtra(idx)}
              className="p-1.5 rounded-md text-neutral-400 hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-100 transition-colors shrink-0"
              title="Remove"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        ))}

        {/* Add button */}
        <button
          type="button"
          onClick={handleAddExtra}
          className="flex items-center gap-2 px-3 py-2 rounded-lg border border-dashed border-neutral-300 dark:border-neutral-600 text-sm text-neutral-500 dark:text-neutral-400 hover:border-brand-400 hover:text-brand-700 dark:hover:text-brand-400 transition-colors w-full justify-center"
        >
          <span className="text-base leading-none">+</span>
          Add
        </button>
      </div>

      {/* Right: live JSON preview */}
      <div className="flex flex-col">
        <div className="flex-1 rounded-lg border border-neutral-200 dark:border-neutral-700 bg-neutral-950 overflow-hidden">
          <div className="flex items-center gap-1.5 px-3 py-2 border-b border-neutral-800 bg-neutral-900">
            <span className="w-2.5 h-2.5 rounded-full bg-brand-200 dark:bg-neutral-700" />
            <span className="w-2.5 h-2.5 rounded-full bg-brand-200 dark:bg-neutral-700" />
            <span className="w-2.5 h-2.5 rounded-full bg-brand-200 dark:bg-neutral-700" />
            <span className="ml-2 text-xs text-neutral-500 font-mono">
              Json
            </span>
          </div>
          <pre className="p-4 text-xs font-mono leading-relaxed overflow-auto min-h-[120px] text-brand-700 dark:text-brand-300">
            {JSON.stringify(previewJson, null, 2)}
          </pre>
        </div>
      </div>
    </div>
  );
};

// ─── Health Config ───────────────────────────────────────────────────────────

const HEALTH_CONFIG_ROWS = [
  { key: "imei", defaultValue: "IMEI" },
  { key: "vd", defaultValue: "VD" },
  { key: "online", defaultValue: "ONLINE" },
  { key: "wifi_rssi", defaultValue: "WIFIRSSI" },
  { key: "rssi", defaultValue: "RSSI" },
  { key: "battery_voltage", defaultValue: "VBATT" },
  { key: "uptime", defaultValue: "UPTIME" },
  { key: "firmware", defaultValue: "FIRMWARE" },
  { key: "last_error", defaultValue: "LASTSTERR" },
  { key: "timestamp", defaultValue: "TIMESTAMP" },
  { key: "send_interval", defaultValue: "STINTERVAL" },
];

export const HealthConfigBuilder: React.FC<{
  onChange: (val: Record<string, unknown>) => void;
  initialConfig?: Record<string, unknown>;
}> = ({ onChange, initialConfig }) => (
  <ConfigBuilder
    rows={HEALTH_CONFIG_ROWS}
    onChange={onChange}
    initialConfig={initialConfig}
  />
);

// ─── Inverter Config ─────────────────────────────────────────────────────────

const INVERTER_CONFIG_ROWS = [
  { key: "alarm_1", defaultValue: "I1-AL1" },
  { key: "alarm_2", defaultValue: "I1-AL2" },
  { key: "alarm_3", defaultValue: "I1-AL3" },
  { key: "ac_current_b", defaultValue: "I1-IB" },
  { key: "ac_current_r", defaultValue: "I1-IR" },
  { key: "ac_current_y", defaultValue: "I1-IY" },
  { key: "ac_voltage_b", defaultValue: "I1-VB" },
  { key: "ac_voltage_r", defaultValue: "I1-VR" },
  { key: "ac_voltage_y", defaultValue: "I1-VY" },
  { key: "mppt1_voltage", defaultValue: "I1-V1" },
  { key: "mppt2_voltage", defaultValue: "I1-V2" },
  { key: "mppt3_voltage", defaultValue: "I1-V3" },
  { key: "mppt4_voltage", defaultValue: "I1-V4" },
  { key: "mppt5_voltage", defaultValue: "I1-V5" },
  { key: "mppt6_voltage", defaultValue: "I1-V6" },
  { key: "mppt7_voltage", defaultValue: "I1-V7" },
  { key: "mppt8_voltage", defaultValue: "I1-V8" },
  { key: "mppt9_voltage", defaultValue: "I1-V9" },
  { key: "mppt10_voltage", defaultValue: "I1-V10" },
  { key: "mppt11_voltage", defaultValue: "I1-V11" },
  { key: "mppt12_voltage", defaultValue: "I1-V12" },
  { key: "mppt13_voltage", defaultValue: "I1-V13" },
  { key: "mppt14_voltage", defaultValue: "I1-V14" },
  { key: "ac_frequency_hz", defaultValue: "I1-FR" },
  { key: "ac_power_factor", defaultValue: "I1-PF" },
  { key: "inverter_status", defaultValue: "I1-ST" },
  { key: "string1_current", defaultValue: "I1-C1" },
  { key: "string2_current", defaultValue: "I1-C2" },
  { key: "string3_current", defaultValue: "I1-C3" },
  { key: "string4_current", defaultValue: "I1-C4" },
  { key: "string5_current", defaultValue: "I1-C5" },
  { key: "string6_current", defaultValue: "I1-C6" },
  { key: "string7_current", defaultValue: "I1-C7" },
  { key: "string8_current", defaultValue: "I1-C8" },
  { key: "string9_current", defaultValue: "I1-C9" },
  { key: "string10_current", defaultValue: "I1-C10" },
  { key: "string11_current", defaultValue: "I1-C11" },
  { key: "string12_current", defaultValue: "I1-C12" },
  { key: "string13_current", defaultValue: "I1-C13" },
  { key: "string14_current", defaultValue: "I1-C14" },
  { key: "string15_current", defaultValue: "I1-C15" },
  { key: "string16_current", defaultValue: "I1-C16" },
  { key: "string17_current", defaultValue: "I1-C17" },
  { key: "string18_current", defaultValue: "I1-C18" },
  { key: "string19_current", defaultValue: "I1-C19" },
  { key: "string20_current", defaultValue: "I1-C20" },
  { key: "string21_current", defaultValue: "I1-C21" },
  { key: "string22_current", defaultValue: "I1-C22" },
  { key: "string23_current", defaultValue: "I1-C23" },
  { key: "string24_current", defaultValue: "I1-C24" },
  { key: "string25_current", defaultValue: "I1-C25" },
  { key: "string26_current", defaultValue: "I1-C26" },
  { key: "string27_current", defaultValue: "I1-C27" },
  { key: "string28_current", defaultValue: "I1-C28" },
  { key: "string29_current", defaultValue: "I1-C29" },
  { key: "string30_current", defaultValue: "I1-C30" },
  { key: "today_energy_kwh", defaultValue: "I1-FKWH" },
  { key: "total_dc_voltage", defaultValue: "I1-DCV" },
  { key: "total_energy_kwh", defaultValue: "I1-KWH" },
  { key: "total_dc_power_kw", defaultValue: "I1-DCKW" },
  { key: "ac_active_power_kw", defaultValue: "I1-PW" },
  { key: "heat_sink_temperature", defaultValue: "I1-TMP2" },
  { key: "ac_reactive_power_kvar", defaultValue: "I1-RPW" },
  { key: "insulation_resistance_mohm", defaultValue: "I1-OHM" },
  { key: "inverter_efficiency_percent", defaultValue: "I1-EF" },
];

export const InverterConfigBuilder: React.FC<{
  onChange: (val: Record<string, unknown>) => void;
  initialConfig?: Record<string, unknown>;
}> = ({ onChange, initialConfig }) => (
  <ConfigBuilder
    rows={INVERTER_CONFIG_ROWS}
    onChange={onChange}
    initialConfig={initialConfig}
  />
);

// ─── Multi-Inverter Config ──────────────────────────────────────────────────

export const MultiInverterConfigBuilder: React.FC<{
  onChange: (val: Record<string, Record<string, unknown>>) => void;
  initialConfig?: Record<string, Record<string, unknown>>;
}> = ({ onChange, initialConfig = {} }) => {
  const initialInverterCount = Math.max(Object.keys(initialConfig).length, 1);
  
  const [inverterCount, setInverterCount] = React.useState(initialInverterCount);
  const [inverterConfigs, setInverterConfigs] = React.useState<Record<string, Record<string, unknown>>>(
    () => Object.keys(initialConfig).length > 0 ? initialConfig : {}
  );

  // Re-sync when initialConfig loads async (edit mode)
  const prevInitialRef = React.useRef(initialConfig);
  React.useEffect(() => {
    const prev = prevInitialRef.current;
    const prevStr = JSON.stringify(prev);
    const nextStr = JSON.stringify(initialConfig);
    if (prevStr !== nextStr && Object.keys(initialConfig).length > 0) {
      setInverterCount(Object.keys(initialConfig).length);
      setInverterConfigs(initialConfig);
      prevInitialRef.current = initialConfig;
    }
  }, [initialConfig]);

  const generateDefaultInverterConfig = (inverterNumber: number): Record<string, unknown> => {
    const config: Record<string, unknown> = {};
    INVERTER_CONFIG_ROWS.forEach((row) => {
      // Replace I1 with I{inverterNumber}
      const updatedDefault = row.defaultValue.replace(/I1/g, `I${inverterNumber}`);
      config[row.key] = updatedDefault;
    });
    return config;
  };

  const handleInverterCountChange = (count: number) => {
    if (count < 1) return;
    
    setInverterCount(count);
    
    const updated: Record<string, Record<string, unknown>> = {};
    
    // Preserve existing inverters or create new ones
    for (let i = 1; i <= count; i++) {
      const invKey = `inv${i}`;
      updated[invKey] = inverterConfigs[invKey] || generateDefaultInverterConfig(i);
    }
    
    setInverterConfigs(updated);
    onChange(updated);
  };

  const handleInverterConfigChange = (inverterIndex: number, config: Record<string, unknown>) => {
    const invKey = `inv${inverterIndex}`;
    const updated = { ...inverterConfigs, [invKey]: config };
    setInverterConfigs(updated);
    onChange(updated);
  };

  return (
    <div className="space-y-6">
      {/* Inverter count selector */}
      <div className="flex items-center gap-3 p-3 rounded-lg border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-800">
        <label className="text-sm font-semibold text-neutral-700 dark:text-neutral-200 whitespace-nowrap">
          Number of Inverters:
        </label>
        <input
          type="number"
          value={inverterCount}
          min={1}
          max={20}
          onChange={(e) => handleInverterCountChange(Number(e.target.value))}
          className="w-20 h-8 px-2 rounded-md border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-900 text-neutral-900 dark:text-neutral-100 text-sm outline-none focus:ring-2 focus:ring-brand-600 focus:border-brand-500"
        />
      </div>

      {/* Inverter config builders */}
      <div className="space-y-8">
        {Array.from({ length: inverterCount }).map((_, idx) => {
          const inverterNumber = idx + 1;
          const invKey = `inv${inverterNumber}`;
          const currentConfig = inverterConfigs[invKey] || generateDefaultInverterConfig(inverterNumber);

          return (
            <div key={invKey} className="space-y-3">
              <div className="flex items-center gap-2 px-3 py-2 rounded-lg bg-neutral-100 dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700">
                <span className="text-sm font-semibold text-neutral-700 dark:text-neutral-200">
                  Inverter {inverterNumber}
                </span>
                <span className="text-xs text-neutral-500 dark:text-neutral-400 ml-auto">
                  ({invKey})
                </span>
              </div>
              <ConfigBuilder
                rows={INVERTER_CONFIG_ROWS}
                onChange={(config) => handleInverterConfigChange(inverterNumber, config)}
                initialConfig={currentConfig}
              />
            </div>
          );
        })}
      </div>

      {/* JSON preview of entire structure */}
      <div className="rounded-lg border border-neutral-200 dark:border-neutral-700 bg-neutral-950 overflow-hidden">
        <div className="flex items-center gap-1.5 px-3 py-2 border-b border-neutral-800 bg-neutral-900">
          <span className="w-2.5 h-2.5 rounded-full bg-brand-200 dark:bg-neutral-700" />
          <span className="w-2.5 h-2.5 rounded-full bg-brand-200 dark:bg-neutral-700" />
          <span className="w-2.5 h-2.5 rounded-full bg-brand-200 dark:bg-neutral-700" />
          <span className="ml-2 text-xs text-neutral-500 font-mono">Device Inverter Config Json</span>
        </div>
        <pre className="p-4 text-xs font-mono leading-relaxed overflow-auto min-h-[200px] text-brand-700 dark:text-brand-300">
          {JSON.stringify(inverterConfigs, null, 2)}
        </pre>
      </div>
    </div>
  );
};

// ─── Alarm Config ────────────────────────────────────────────────────────────

const ALARM_CONFIG_ROWS = [
  { key: "alarm_key_1", defaultValue: "alarm_key_1" },
  { key: "alarm_key_2", defaultValue: "alarm_key_2" },
  { key: "alarm_key_3", defaultValue: "alarm_key_3" },
  { key: "fault_key_1", defaultValue: "fault_key_1" },
  { key: "fault_key_2", defaultValue: "fault_key_2" },
  { key: "warning_key_1", defaultValue: "warning_key_1" },
  { key: "warning_key_2", defaultValue: "warning_key_2" },
];

export const AlarmConfigBuilder: React.FC<{
  onChange: (val: Record<string, unknown>) => void;
  initialConfig?: Record<string, unknown>;
}> = ({ onChange, initialConfig }) => (
  <ConfigBuilder
    rows={ALARM_CONFIG_ROWS}
    onChange={onChange}
    initialConfig={initialConfig}
  />
);

// ─── VD Map (fixed health:0 only) ────────────────────────────────────────────

export const VdMapBuilder: React.FC<{
  onChange: (val: Record<string, unknown>) => void;
  initialConfig?: Record<string, unknown>;
}> = ({ onChange, initialConfig = {} }) => {
  const [healthValue, setHealthValue] = React.useState<number>(() => {
    const v = initialConfig["health"];
    return v !== undefined ? Number(v) : 0;
  });

  // Re-sync when initialConfig loads async
  const prevInitialRef = React.useRef(initialConfig);
  React.useEffect(() => {
    const prev = prevInitialRef.current;
    if (
      JSON.stringify(prev) !== JSON.stringify(initialConfig) &&
      Object.keys(initialConfig).length > 0
    ) {
      const v = initialConfig["health"];
      setHealthValue(v !== undefined ? Number(v) : 0);
      prevInitialRef.current = initialConfig;
    }
  }, [initialConfig]);

  const handleValueChange = (val: string) => {
    const num = val === "" ? 0 : Number(val);
    if (isNaN(num) || num < 0) return;
    setHealthValue(num);
    onChange({ health: num });
  };

  const previewJson = { health: healthValue };

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
      {/* Left: single fixed row */}
      <div className="space-y-2">
        <div className="flex items-center gap-3 p-3 rounded-lg border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-800 min-w-0">
          {/* Fixed key — not editable */}
          <span className="text-sm font-mono font-semibold w-16 shrink-0 text-neutral-700 dark:text-neutral-200">
            health
          </span>
          <span className="text-neutral-300 dark:text-neutral-600 text-xs select-none">:</span>
          {/* Editable number value */}
          <input
            type="number"
            value={healthValue}
            min={0}
            onChange={(e) => handleValueChange(e.target.value)}
            className="flex-1 h-8 px-2 rounded-md border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-900 text-neutral-900 dark:text-neutral-100 text-sm outline-none focus:ring-2 focus:ring-brand-600 focus:border-brand-500 min-w-0"
          />
        </div>
      </div>

      {/* Right: live JSON preview */}
      <div className="flex flex-col">
        <div className="flex-1 rounded-lg border border-neutral-200 dark:border-neutral-700 bg-neutral-950 overflow-hidden">
          <div className="flex items-center gap-1.5 px-3 py-2 border-b border-neutral-800 bg-neutral-900">
            <span className="w-2.5 h-2.5 rounded-full bg-brand-200 dark:bg-neutral-700" />
            <span className="w-2.5 h-2.5 rounded-full bg-brand-200 dark:bg-neutral-700" />
            <span className="w-2.5 h-2.5 rounded-full bg-brand-200 dark:bg-neutral-700" />
            <span className="ml-2 text-xs text-neutral-500 font-mono">Json</span>
          </div>
          <pre className="p-4 text-xs font-mono leading-relaxed overflow-auto min-h-[120px] text-brand-700 dark:text-brand-300">
            {JSON.stringify(previewJson, null, 2)}
          </pre>
        </div>
      </div>
    </div>
  );
};

// ─── Config JSON Builder (edit mode) ────────────────────────────────────────

export const ConfigJsonBuilder: React.FC<{
  onChange: (val: Record<string, unknown>) => void;
  initialConfig?: Record<string, unknown>;
}> = ({ onChange, initialConfig = {} }) => {
  const [rows, setRows] = React.useState<{ key: string; value: string }[]>(
    () => Object.entries(initialConfig).map(([key, value]) => ({ key, value: String(value) })),
  );

  // Sync if initialConfig loads after mount (edit mode async fetch)
  const prevInitialRef = React.useRef(initialConfig);
  React.useEffect(() => {
    const prev = prevInitialRef.current;
    const prevStr = JSON.stringify(prev);
    const nextStr = JSON.stringify(initialConfig);
    if (prevStr !== nextStr && Object.keys(initialConfig).length > 0) {
      setRows(Object.entries(initialConfig).map(([key, value]) => ({ key, value: String(value) })));
      prevInitialRef.current = initialConfig;
    }
  }, [initialConfig]);

  const deriveAndPush = (updated: { key: string; value: string }[]) => {
    const result: Record<string, unknown> = {};
    updated.forEach((r) => { if (r.key.trim()) result[r.key.trim()] = r.value; });
    onChange(result);
  };

  const handleAdd = () => {
    setRows((prev) => [...prev, { key: "", value: "" }]);
  };

  const handleKeyChange = (idx: number, val: string) => {
    const updated = rows.map((r, i) => i === idx ? { ...r, key: val } : r);
    setRows(updated);
    deriveAndPush(updated);
  };

  const handleValueChange = (idx: number, val: string) => {
    const updated = rows.map((r, i) => i === idx ? { ...r, value: val } : r);
    setRows(updated);
    deriveAndPush(updated);
  };

  const handleRemove = (idx: number) => {
    const updated = rows.filter((_, i) => i !== idx);
    setRows(updated);
    deriveAndPush(updated);
  };

  const previewJson: Record<string, unknown> = {};
  rows.forEach((r) => { if (r.key.trim()) previewJson[r.key.trim()] = r.value; });

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
      {/* Left: rows + Add button */}
      <div className="space-y-2">
        {rows.length === 0 && (
          <div className="flex items-center justify-center h-16 rounded-lg border border-dashed border-neutral-200 dark:border-neutral-700 text-xs text-neutral-400 dark:text-neutral-500">
            No entries yet — click Add to start
          </div>
        )}

        {rows.map((row, idx) => (
          <div
            key={idx}
            className="flex items-center gap-2 p-3 rounded-lg border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-800 min-w-0"
          >
            <input
              type="text"
              value={row.key}
              onChange={(e) => handleKeyChange(idx, e.target.value)}
              placeholder="Key"
              className="w-36 h-8 px-2 rounded-md border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-900 text-neutral-900 dark:text-neutral-100 text-sm font-mono outline-none focus:ring-2 focus:ring-brand-600 focus:border-brand-500 shrink-0 truncate"
            />
            <span className="text-neutral-300 dark:text-neutral-600 text-xs select-none">:</span>
            <input
              type="text"
              value={row.value}
              onChange={(e) => handleValueChange(idx, e.target.value)}
              placeholder="Value"
              className="flex-1 h-8 px-2 rounded-md border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-900 text-neutral-900 dark:text-neutral-100 text-sm outline-none focus:ring-2 focus:ring-brand-600 focus:border-brand-500 min-w-0"
            />
            <button
              type="button"
              onClick={() => handleRemove(idx)}
              className="p-1.5 rounded-md text-neutral-400 hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-100 transition-colors shrink-0"
              title="Remove"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        ))}

        <button
          type="button"
          onClick={handleAdd}
          className="flex items-center gap-2 px-3 py-2 rounded-lg border border-dashed border-neutral-300 dark:border-neutral-600 text-sm text-neutral-500 dark:text-neutral-400 hover:border-brand-400 hover:text-brand-700 dark:hover:text-brand-400 transition-colors w-full justify-center"
        >
          <span className="text-base leading-none">+</span>
          Add
        </button>
      </div>

      {/* Right: live JSON preview */}
      <div className="flex flex-col">
        <div className="flex-1 rounded-lg border border-neutral-200 dark:border-neutral-700 bg-neutral-950 overflow-hidden">
          <div className="flex items-center gap-1.5 px-3 py-2 border-b border-neutral-800 bg-neutral-900">
            <span className="w-2.5 h-2.5 rounded-full bg-brand-200 dark:bg-neutral-700" />
            <span className="w-2.5 h-2.5 rounded-full bg-brand-200 dark:bg-neutral-700" />
            <span className="w-2.5 h-2.5 rounded-full bg-brand-200 dark:bg-neutral-700" />
            <span className="ml-2 text-xs text-neutral-500 font-mono">Json</span>
          </div>
          <pre className="p-4 text-xs font-mono leading-relaxed overflow-auto min-h-[120px] text-brand-700 dark:text-brand-300">
            {Object.keys(previewJson).length === 0
              ? "{\n  // empty\n}"
              : JSON.stringify(previewJson, null, 2)}
          </pre>
        </div>
      </div>
    </div>
  );
};