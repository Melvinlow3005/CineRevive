export function Label({ htmlFor, className = "", children, ...props }) {
  return (
    <label htmlFor={htmlFor} className={`text-sm font-medium ${className}`} {...props}>
      {children}
    </label>
  );
}
