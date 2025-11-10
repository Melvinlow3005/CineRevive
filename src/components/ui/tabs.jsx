import { createContext, useContext } from "react";

const TabsCtx = createContext({ value: "", setValue: () => {} });

export function Tabs({ value, onValueChange, children }) {
  return <TabsCtx.Provider value={{ value, setValue: onValueChange }}>{children}</TabsCtx.Provider>;
}

export function TabsList({ children, className = "" }) {
  return <div className={`inline-flex rounded-md border border-border p-1 ${className}`}>{children}</div>;
}

export function TabsTrigger({ value, children }) {
  const { value: curr, setValue } = useContext(TabsCtx);
  const active = curr === value;
  return (
    <button
      onClick={() => setValue && setValue(value)}
      className={`px-3 py-1 text-sm rounded ${active ? "bg-primary text-primary-foreground" : "hover:bg-gray-100"}`}
    >
      {children}
    </button>
  );
}

export function TabsContent({ value, children, className = "" }) {
  const { value: curr } = useContext(TabsCtx);
  if (curr !== value) return null;
  return <div className={className}>{children}</div>;
}
