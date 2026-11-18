export default function GlassCard({
  children,
  interactive = false,
  padding = "22px",
  style = {},
  className = "",
  onClick
}) {
  return (
    <div
      onClick={onClick}
      className={`glass-card ${interactive ? "glass-card-interactive" : ""} ${className}`}
      style={{
        padding,
        cursor: onClick ? "pointer" : "default",
        ...style
      }}
    >
      {children}
    </div>
  );
}