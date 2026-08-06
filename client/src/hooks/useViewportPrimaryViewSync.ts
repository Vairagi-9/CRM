import { useLayoutEffect, useState, type Dispatch, type SetStateAction } from "react";
import type { AppDispatch } from "@/store";
import { setViewMode } from "@/store/inventorySlice";
import { setTaskView } from "@/store/taskSlice";

const INVENTORY_VIEW_STORAGE_KEY = "inventory-view-preference";
const TASK_VIEW_STORAGE_KEY = "taskView";

function getStoredInventoryViewMode(): "cards" | "list" {
  if (typeof window === "undefined") return "cards";
  return window.localStorage.getItem(INVENTORY_VIEW_STORAGE_KEY) === "list"
    ? "list"
    : "cards";
}

function getStoredTaskViewMode(): "list" | "board" {
  if (typeof window === "undefined") return "board";

  try {
    const rawValue = window.localStorage.getItem(TASK_VIEW_STORAGE_KEY);
    return rawValue === "list" || rawValue === "board" ? rawValue : "board";
  } catch {
    return "board";
  }
}

const MOBILE_MQ = "(max-width: 767px)";

function subscribeMediaQuery(mq: MediaQueryList, handler: () => void) {
  if (typeof mq.addEventListener === "function") {
    mq.addEventListener("change", handler);
    return () => mq.removeEventListener("change", handler);
  }
  mq.addListener(handler);
  return () => mq.removeListener(handler);
}

/** `true` when viewport matches mobile breakpoint (same as other list/board sync hooks). */
export function useMobileViewportMatch(): boolean {
  const [matches, setMatches] = useState(() =>
    typeof window !== "undefined" ? window.matchMedia(MOBILE_MQ).matches : false,
  );

  useLayoutEffect(() => {
    const mq = window.matchMedia(MOBILE_MQ);
    const sync = () => setMatches(mq.matches);
    sync();
    return subscribeMediaQuery(mq, sync);
  }, []);

  return matches;
}

/**
 * Contacts module: card grid on mobile; on desktop restore table vs cards from `getStored` (e.g. localStorage).
 */
export function useTableCardViewportSync(
  applyView: (next: "table" | "cards") => void,
  getStored: () => "table" | "cards",
): void {
  useLayoutEffect(() => {
    const mq = window.matchMedia(MOBILE_MQ);
    const sync = () => {
      applyView(mq.matches ? "cards" : getStored());
    };
    sync();
    return subscribeMediaQuery(mq, sync);
  }, [applyView, getStored]);
}

/** Company-style: table (list) on desktop, cards on mobile. */
export function useListCardViewportSync(setView: (v: "list" | "card") => void): void {
  useLayoutEffect(() => {
    const mq = window.matchMedia(MOBILE_MQ);
    const sync = () => setView(mq.matches ? "card" : "list");
    sync();
    return subscribeMediaQuery(mq, sync);
  }, [setView]);
}

/** User / Invoice / Order / reports: table on desktop, card grid (board) on mobile. */
export function useListBoardViewportSync(setView: (v: "list" | "board") => void): void {
  useLayoutEffect(() => {
    const mq = window.matchMedia(MOBILE_MQ);
    const sync = () => setView(mq.matches ? "board" : "list");
    sync();
    return subscribeMediaQuery(mq, sync);
  }, [setView]);
}

/**
 * Projects: cards on mobile; on desktop, list table unless user is on board (kanban kept on wide screens).
 */
export function useProjectListCardBoardViewportSync(
  setView: Dispatch<SetStateAction<"list" | "card" | "board">>,
): void {
  useLayoutEffect(() => {
    const mq = window.matchMedia(MOBILE_MQ);
    const sync = () => {
      setView((v) => {
        if (mq.matches) return "card";
        if (v === "board") return "board";
        return "list";
      });
    };
    sync();
    return subscribeMediaQuery(mq, sync);
  }, [setView]);
}

/** Tasks module (Redux): board on mobile; on desktop restore list vs board from localStorage. */
export function useTaskListBoardViewportSync(dispatch: AppDispatch): void {
  useLayoutEffect(() => {
    const mq = window.matchMedia(MOBILE_MQ);
    const sync = () => {
      dispatch(setTaskView(mq.matches ? "board" : getStoredTaskViewMode()));
    };
    sync();
    return subscribeMediaQuery(mq, sync);
  }, [dispatch]);
}

/** Inventory: cards on mobile; on desktop restore from localStorage (list vs cards). */
export function useInventoryViewViewportSync(dispatch: AppDispatch): void {
  useLayoutEffect(() => {
    const mq = window.matchMedia(MOBILE_MQ);
    const sync = () => {
      dispatch(setViewMode(mq.matches ? "cards" : getStoredInventoryViewMode()));
    };
    sync();
    return subscribeMediaQuery(mq, sync);
  }, [dispatch]);
}
