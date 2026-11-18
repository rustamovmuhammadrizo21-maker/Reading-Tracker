import Button from "./Button";

export default function EmptyState({ icon: Icon, title, description, actionLabel, onAction }) {
  return (
    <div
      className="glass-card"
      style={{
        padding: "48px 24px",
        textAlign: "center",
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        gap: "14px"
      }}
    >
      {Icon && (
        <div
          style={{
            width: "56px",
            height: "56px",
            borderRadius: "16px",
            background: "rgba(160, 189, 219, 0.1)",
            border: "1px solid rgba(160, 189, 219, 0.25)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            marginBottom: "4px"
          }}
        >
          <Icon size={26} color="#A0BDDB" />
        </div>
      )}
      <h3 style={{ fontSize: "1.15rem", fontWeight: 700, color: "#FFFFFF" }}>{title}</h3>
      {description && (
        <p style={{ fontSize: "0.9rem", color: "#94A3B8", maxWidth: "420px", lineHeight: 1.55 }}>
          {description}
        </p>
      )}
      {actionLabel && onAction && (
        <div style={{ marginTop: "8px" }}>
          <Button variant="primary" onClick={onAction}>
            {actionLabel}
          </Button>
        </div>
      )}
    </div>
  );
}