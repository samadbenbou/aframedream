import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';

const Ctx = createContext<{ label: string | null; setLabel: (l: string | null) => void }>({ label: null, setLabel: () => undefined });

export function BreadcrumbProvider({ children }: { children: ReactNode }) {
  const [label, setLabel] = useState<string | null>(null);
  return <Ctx.Provider value={{ label, setLabel }}>{children}</Ctx.Provider>;
}

/** Let a detail page name the last breadcrumb (e.g. the lead's name instead of its id). */
export function useBreadcrumbLabel(label: string | null | undefined) {
  const { setLabel } = useContext(Ctx);
  useEffect(() => {
    setLabel(label ?? null);
    return () => setLabel(null);
  }, [label, setLabel]);
}

export const useBreadcrumbCtx = () => useContext(Ctx);
