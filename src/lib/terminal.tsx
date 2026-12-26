"use client";

import {
  createContext,
  useContext,
  useState,
  useCallback,
  ReactNode,
  useRef,
} from "react";

interface CurrentBlock {
  id: string;
  content: ReactNode;
}

interface TerminalContextValue {
  history: ReactNode[];
  navKey: number;
  currentDir: string;
  register: (id: string, content: ReactNode) => void;
  forceNav: () => void;
  /** The directory before this navigation, or null if none has been listed yet */
  getCurrentDir: () => string | null;
  setCurrentDir: (dir: string) => void;
}

const TerminalContext = createContext<TerminalContextValue>({
  history: [],
  navKey: 0,
  currentDir: "",
  register: () => {},
  forceNav: () => {},
  getCurrentDir: () => null,
  setCurrentDir: () => {},
});

/**
 * One page visit. Listings record the directory they were reached from here, so
 * their copy in the scrollback repeats the same CD command.
 */
export interface Visit {
  getCameFrom: () => string | null;
  setCameFrom: (dir: string | null) => void;
}

export function createVisit(): Visit {
  let cameFrom: string | null = null;
  return {
    getCameFrom: () => cameFrom,
    setCameFrom: (dir) => { cameFrom = dir; },
  };
}

export const VisitContext = createContext<Visit>({ getCameFrom: () => null, setCameFrom: () => {} });

export function TerminalProvider({ children }: { children: ReactNode }) {
  const [history, setHistory] = useState<ReactNode[]>([]);
  const [navKey, setNavKey] = useState(0);
  const [currentDir, setCurrentDirState] = useState("");

  const dirRef = useRef<string | null>(null);
  const getCurrentDir = useCallback(() => dirRef.current, []);
  const setCurrentDir = useCallback((dir: string) => {
    dirRef.current = dir;
    setCurrentDirState(dir);
  }, []);

  const currentRef = useRef<CurrentBlock | null>(null);
  const lastPushedRef = useRef<string | null>(null);

  const register = useCallback((id: string, content: ReactNode) => {
    if (currentRef.current && currentRef.current.id === id) {
      currentRef.current = { id, content };
      return;
    }
    if (currentRef.current && currentRef.current.id !== lastPushedRef.current) {
      const prev = currentRef.current.content;
      lastPushedRef.current = currentRef.current.id;
      setHistory((h) => [...h, prev]);
    }
    currentRef.current = { id, content };
  }, []);

  const forceNav = useCallback(() => {
    if (currentRef.current) {
      const prev = currentRef.current.content;
      lastPushedRef.current = currentRef.current.id;
      setHistory((h) => [...h, prev]);
      currentRef.current = null;
    }
    setNavKey((k) => k + 1);
  }, []);

  return (
    <TerminalContext.Provider value={{ history, navKey, currentDir, register, forceNav, getCurrentDir, setCurrentDir }}>
      {children}
    </TerminalContext.Provider>
  );
}

export function useTerminal() {
  return useContext(TerminalContext);
}
