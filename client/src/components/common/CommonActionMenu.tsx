import Button from "@/components/common/Button";
import { MoreHorizontal } from "lucide-react";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";

export interface CommonActionMenuItem {
  key: string;
  label: string;
  onClick: () => void;
  tone?: "default" | "danger";
  disabled?: boolean;
}

interface CommonActionMenuProps {
  items: CommonActionMenuItem[];
  buttonLabel?: string;
  align?: "left" | "right";
}

export default function CommonActionMenu({
  items,
  buttonLabel = "Open actions",
  align = "right",
}: CommonActionMenuProps) {
  const [open, setOpen] = useState(false);
  const [menuStyle, setMenuStyle] = useState<{ top: number; left: number; maxHeight: number } | null>(null);
  const rootRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLDivElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;

    const handleOutside = (event: MouseEvent) => {
      const target = event.target as Node;
      if (
        rootRef.current &&
        !rootRef.current.contains(target) &&
        menuRef.current &&
        !menuRef.current.contains(target)
      ) {
        setOpen(false);
      }
    };

    document.addEventListener("mousedown", handleOutside);
    return () => document.removeEventListener("mousedown", handleOutside);
  }, [open]);

  useLayoutEffect(() => {
    if (!open || !triggerRef.current || !menuRef.current) return;

    const gap = 8;
    const viewportPadding = 12;
    const buttonRect = triggerRef.current.getBoundingClientRect();
    const menuRect = menuRef.current.getBoundingClientRect();
    const viewportWidth = window.innerWidth;
    const viewportHeight = window.innerHeight;

    let left =
      align === "right"
        ? buttonRect.right - menuRect.width
        : buttonRect.left;
    left = Math.min(
      Math.max(left, viewportPadding),
      viewportWidth - menuRect.width - viewportPadding,
    );

    const spaceBelow = viewportHeight - buttonRect.bottom - viewportPadding;
    const spaceAbove = buttonRect.top - viewportPadding;
    const shouldOpenUpward = spaceBelow < menuRect.height && spaceAbove > spaceBelow;

    const top = shouldOpenUpward
      ? Math.max(viewportPadding, buttonRect.top - menuRect.height - gap)
      : Math.min(viewportHeight - menuRect.height - viewportPadding, buttonRect.bottom + gap);

    setMenuStyle({
      top,
      left,
      maxHeight: Math.max(160, shouldOpenUpward ? spaceAbove - gap : spaceBelow - gap),
    });
  }, [align, items.length, open]);

  useEffect(() => {
    if (!open) return;

    const updatePosition = () => {
      if (!triggerRef.current || !menuRef.current) return;

      const gap = 8;
      const viewportPadding = 12;
      const buttonRect = triggerRef.current.getBoundingClientRect();
      const menuRect = menuRef.current.getBoundingClientRect();
      const viewportWidth = window.innerWidth;
      const viewportHeight = window.innerHeight;

      let left =
        align === "right"
          ? buttonRect.right - menuRect.width
          : buttonRect.left;
      left = Math.min(
        Math.max(left, viewportPadding),
        viewportWidth - menuRect.width - viewportPadding,
      );

      const spaceBelow = viewportHeight - buttonRect.bottom - viewportPadding;
      const spaceAbove = buttonRect.top - viewportPadding;
      const shouldOpenUpward = spaceBelow < menuRect.height && spaceAbove > spaceBelow;

      const top = shouldOpenUpward
        ? Math.max(viewportPadding, buttonRect.top - menuRect.height - gap)
        : Math.min(viewportHeight - menuRect.height - viewportPadding, buttonRect.bottom + gap);

      setMenuStyle({
        top,
        left,
        maxHeight: Math.max(160, shouldOpenUpward ? spaceAbove - gap : spaceBelow - gap),
      });
    };

    window.addEventListener("resize", updatePosition);
    window.addEventListener("scroll", updatePosition, true);
    return () => {
      window.removeEventListener("resize", updatePosition);
      window.removeEventListener("scroll", updatePosition, true);
    };
  }, [align, open]);

  return (
    <div
      className="relative"
      ref={rootRef}
      data-no-row-click="true"
      onClick={(event) => event.stopPropagation()}
      onMouseDown={(event) => event.stopPropagation()}
    >
      <div ref={triggerRef}>
        <Button
          type="button"
          variant="secondary"
          size="sm"
          className="h-9 w-9 rounded-lg p-0"
          aria-label={buttonLabel}
          onClick={(event) => {
            event.stopPropagation();
            setOpen((current) => !current);
          }}
        >
          <MoreHorizontal className="h-4 w-4" />
        </Button>
      </div>
      {open && typeof document !== "undefined"
        ? createPortal(
            <div
              ref={menuRef}
              className="card fixed z-[90] min-w-[180px] overflow-y-auto rounded-xl p-1.5 shadow-2xl"
              style={{
                top: menuStyle?.top,
                left: menuStyle?.left,
                maxHeight: menuStyle?.maxHeight,
              }}
            >
              {items.map((item) => (
                <button
                  key={item.key}
                  type="button"
                  className={`flex w-full items-center rounded-lg px-3 py-2 text-left text-sm font-medium transition-colors ${
                    item.tone === "danger"
                      ? "text-red-600 hover:bg-red-50 dark:hover:bg-red-500/10"
                      : "hover:bg-[color:var(--cool-grey-00)]"
                  } disabled:cursor-not-allowed disabled:opacity-50`}
                  disabled={item.disabled}
                  onClick={(event) => {
                    event.stopPropagation();
                    item.onClick();
                    setOpen(false);
                  }}
                >
                  {item.label}
                </button>
              ))}
            </div>,
            document.body,
          )
        : null}
    </div>
  );
}
