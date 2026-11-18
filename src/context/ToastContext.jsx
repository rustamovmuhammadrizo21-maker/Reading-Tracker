import { createContext, useContext, useState, useCallback } from "react";
import { CheckCircle2, AlertCircle, Info, Trophy, X } from "lucide-react";

const ToastContext = createContext(null);

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);

  const removeToast = useCallback((id) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const showToast = useCallback(
    ({ title, message, type = "success", duration = 4000 }) => {
      const id = Date.now() + Math.random();
      setToasts((prev) => [...prev, { id, title, message, type }]);
      if (duration > 0) {
        setTimeout(() => removeToast(id), duration);
      }
    },
    [removeToast]
  );

  return (
    <ToastContext.Provider value={{ showToast, removeToast }}>
      {children}
      <div
        style={{
          position: "fixed",
          top: "20px",
          right: "20px",
          zIndex: 9999,
          display: "flex",
          flexDirection: "column",
          gap: "10px",
          maxWidth: "380px",
          width: "calc(100vw - 40px)",
          pointerEvents: "none"
        }}
      >
        {toasts.map((toast) => {
          const iconMap = {
            success: <CheckCircle2 size={19} color="#34D399" />,
            error: <AlertCircle size={19} color="#F87171" />,
            achievement: <Trophy size={19} color="#A0BDDB" />,
            info: <Info size={19} color="#A0BDDB" />
          };

          const borderMap = {
            success: "rgba(52, 211, 153, 0.35)",
            error: "rgba(248, 113, 113, 0.35)",
            achievement: "rgba(160, 189, 219, 0.55)",
            info: "rgba(160, 189, 219, 0.3)"
          };

          return (
            <div
              key={toast.id}
              className="modal-animate"
              style={{
                pointerEvents: "auto",
                background: "rgba(20, 20, 20, 0.9)",
                backdropFilter: "blur(20px)",
                WebkitBackdropFilter: "blur(20px)",
                border: `1px solid ${borderMap[toast.type] || borderMap.info}`,
                borderRadius: "14px",
                padding: "14px 16px",
                boxShadow: "0 16px 36px rgba(0, 0, 0, 0.65)",
                display: "flex",
                alignItems: "flex-start",
                gap: "12px",
                color: "#FFFFFF"
              }}
            >
              <div style={{ marginTop: "2px", flexShrink: 0 }}>
                {iconMap[toast.type] || iconMap.info}
              </div>
              <div style={{ flex: 1 }}>
                {toast.title && (
                  <div style={{ fontWeight: 600, fontSize: "0.9rem", marginBottom: "2px" }}>
                    {toast.title}
                  </div>
                )}
                {toast.message && (
                  <div style={{ fontSize: "0.83rem", color: "#94A3B8", lineHeight: 1.45 }}>
                    {toast.message}
                  </div>
                )}
              </div>
              <button
                onClick={() => removeToast(toast.id)}
                style={{
                  background: "none",
                  border: "none",
                  color: "#64748B",
                  cursor: "pointer",
                  padding: "2px"
                }}
              >
                <X size={16} />
              </button>
            </div>
          );
        })}
      </div>
    </ToastContext.Provider>
  );
}

export function useToast() {
  const ctx = useContext(ToastContext);
  if (!ctx) throw new Error("useToast must be used within a ToastProvider");
  return ctx;
}