import React from "react";

interface ToggleProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  className?: string;
  labelClassName?: string;
}

const safeRandomUUID = (): string => {
  const cryptoObj: Crypto | undefined = (globalThis as any).crypto;
  if (cryptoObj && typeof (cryptoObj as any).randomUUID === "function") {
    return (cryptoObj as any).randomUUID();
  }

  const bytes = new Uint8Array(16);
  if (cryptoObj?.getRandomValues) {
    cryptoObj.getRandomValues(bytes);
  } else {
    for (let i = 0; i < bytes.length; i++) bytes[i] = Math.floor(Math.random() * 256);
  }

  // RFC 4122 v4
  bytes[6] = (bytes[6] & 0x0f) | 0x40;
  bytes[8] = (bytes[8] & 0x3f) | 0x80;

  const toHex = (n: number) => n.toString(16).padStart(2, "0");
  const hex = Array.from(bytes, toHex).join("");
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
};

const Toggle: React.ForwardRefExoticComponent<ToggleProps & React.RefAttributes<HTMLInputElement>> = React.forwardRef(
  ({ label, className = "", labelClassName = "", ...props }, ref) => {
    const id = props.id || `toggle-${safeRandomUUID()}`;

    return (
      <label htmlFor={id} className={`flex items-center justify-between w-full cursor-pointer ${labelClassName}`}>
        {label && (
          <span className="text-sm font-medium text-neutral-700 dark:text-neutral-dark-700">{label}</span>
        )}
        <div className="relative">
          <input
            type="checkbox"
            id={id}
            className={`sr-only peer ${className}`}
            ref={ref}
            {...props}
          />
          <div className="block bg-neutral-300 dark:bg-neutral-dark-300 peer-checked:bg-brand-600 w-12 h-6 rounded-full transition-colors"></div>
          <div className="dot absolute left-1 top-1 bg-white dark:bg-neutral-dark-50 w-4 h-4 rounded-full transition-transform peer-checked:translate-x-6 border border-neutral-200 dark:border-neutral-dark-400 shadow-sm"></div>
        </div>
      </label>
    );
  }
);

export default Toggle;
