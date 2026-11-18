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
  style = {}
}) {
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "6px", ...style }}>
      {label && (
        <label style={{ fontSize: "0.82rem", fontWeight: 500, color: "#CBD5E1" }}>
          {label} {required && <span style={{ color: "#A0BDDB" }}>*</span>}
        </label>
      )}

      {as === "select" ? (
        <select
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
          className="ui-textarea"
          rows={rows}
          value={value}
          onChange={onChange}
          placeholder={placeholder}
          required={required}
        />
      ) : (
        <input
          className="ui-input"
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