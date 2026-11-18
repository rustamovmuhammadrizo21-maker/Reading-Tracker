export default function Button({
  children,
  variant = "primary",
  size = "md",
  icon: Icon,
  disabled = false,
  fullWidth = false,
  type = "button",
  onClick,
  style = {}
}) {
  const variants = {
    primary: {
      background: "#A0BDDB",
      color: "#080813",
      border: "1px solid transparent",
      boxShadow: "0 6px 20px rgba(160, 189, 219, 0.22)"
    },
    secondary: {
      background: "rgba(20, 20, 20, 0.8)",
      color: "#FFFFFF",
      border: "1px solid rgba(255, 255, 255, 0.12)"
    },
    outline: {
      background: "rgba(160, 189, 219, 0.08)",
      color: "#A0BDDB",
      border: "1px solid rgba(160, 189, 219, 0.28)"
    },
    ghost: {
      background: "transparent",
      color: "#94A3B8",
      border: "1px solid transparent"
    },
    danger: {
      background: "rgba(248, 113, 113, 0.12)",
      color: "#F87171",
      border: "1px solid rgba(248, 113, 113, 0.3)"
    }
  };

  const sizes = {
    sm: { padding: "7px 12px", fontSize: "0.82rem", borderRadius: "10px" },
    md: { padding: "10px 16px", fontSize: "0.9rem", borderRadius: "12px" },
    lg: { padding: "13px 22px", fontSize: "0.95rem", borderRadius: "14px" }
  };

  const vStyle = variants[variant] || variants.primary;
  const sStyle = sizes[size] || sizes.md;

  return (
    <button
      type={type}
      disabled={disabled}
      onClick={onClick}
      style={{
        display: "inline-flex",
        alignItems: "center",
        justifyContent: "center",
        gap: "8px",
        fontWeight: 600,
        fontFamily: "inherit",
        cursor: disabled ? "not-allowed" : "pointer",
        opacity: disabled ? 0.55 : 1,
        width: fullWidth ? "100%" : "auto",
        transition: "all 0.18s ease",
        ...vStyle,
        ...sStyle,
        ...style
      }}
    >
      {Icon && <Icon size={size === "sm" ? 15 : 18} />}
      {children}
    </button>
  );
}