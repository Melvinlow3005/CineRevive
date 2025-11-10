export function Input({ className = "", ...props }) {
  return (
    <input
      className={`w-full px-3 h-10 rounded-md border border-border bg-white text-sm outline-none focus:ring-2 focus:ring-primary/40 ${className}`}
      {...props}
    />
  );
}
