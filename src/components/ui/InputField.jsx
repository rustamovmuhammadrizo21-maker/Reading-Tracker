import { useId } from "react";

export default function InputField({
  label,
  type = "text",
  as = "input",
  value,
  onChange,
  placeholder,
  options = [],
  error,
  required = false,
  min,
  max,
  rows = 3,
  className = "",
  autoFocus = false,
  style = {}
}) {
  const id = useId();

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "6px", ...style }}>
      {label && (
        <label htmlFor={id} style={{ fontSize: "0.92rem", fontWeight: 600, color: "#E2E8F0" }}>
          {label}
        </label>
      )}

      {as === "select" ? (
        <select
          id={id}
          className="ui-select"
          value={value}
          onChange={onChange}
          required={required}
        >
          {options.map((opt) => (
            <option key={opt.value} value={opt.value}>
              {opt.label}
            </option>
          ))}
        </select>
      ) : as === "textarea" ? (
        <textarea
          id={id}
          className="ui-textarea"
          rows={rows}
          value={value}
          onChange={onChange}
          placeholder={placeholder}
          required={required}
        />
      ) : (
        <input
          id={id}
          className={`ui-input ${className}`}
          autoFocus={autoFocus}
          type={type}
          value={value}
          onChange={onChange}
          placeholder={placeholder}
          required={required}
          min={min}
          max={max}
        />
      )}

      {error && (
        <span style={{ fontSize: "0.78rem", color: "#F87171" }}>{error}</span>
      )}
    </div>
  );
}