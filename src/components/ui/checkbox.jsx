export function Checkbox({ id, checked, onCheckedChange, disabled, className = "", ...props }) {
  return (
    <input
      id={id}
      type="checkbox"
      checked={!!checked}
      onChange={() => onCheckedChange && onCheckedChange(!checked)}
      disabled={disabled}
      className={`w-4 h-4 rounded border border-gray-400 ${disabled ? "opacity-50" : ""} ${className}`}
      {...props}
    />
  );
}
