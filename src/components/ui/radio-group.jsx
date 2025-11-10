// src/components/ui/radio-group.jsx
import React, { createContext, useContext, useId } from "react";

const RadioCtx = createContext({
  value: undefined,
  setValue: () => {},
  name: "radio-group",
});

export function RadioGroup({ value, onValueChange, children, className = "" }) {
  const name = useId(); // ensures radios are grouped
  return (
    <RadioCtx.Provider value={{ value, setValue: onValueChange, name }}>
      <div role="radiogroup" className={className}>
        {children}
      </div>
    </RadioCtx.Provider>
  );
}

export function RadioGroupItem({ id, value, className = "", disabled = false }) {
  const { value: curr, setValue, name } = useContext(RadioCtx);
  const checked = curr === value;

  return (
    <input
      id={id}
      type="radio"
      name={name}
      value={value}
      checked={!!checked}
      disabled={disabled}
      onChange={() => setValue && setValue(value)}
      className={`w-4 h-4 rounded-full border border-gray-400 ${className}`}
    />
  );
}
