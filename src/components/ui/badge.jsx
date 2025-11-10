export function Badge({ children, variant = "default", className = "" }) {
  const base = "inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium";
  const styles = {
    default: "bg-gray-100 text-gray-800",
    outline: "border border-primary text-primary",
    secondary: "bg-gray-200 text-gray-800",
  };
  return <span className={`${base} ${styles[variant] || styles.default} ${className}`}>{children}</span>;
}
