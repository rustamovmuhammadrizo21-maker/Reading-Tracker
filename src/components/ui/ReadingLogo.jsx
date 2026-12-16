// React o'rami: <ReadingLogo size={36} progress={0.6} />
// reading-tracker-logo.js faylini shu papkaga (masalan src/components/ui/) qo'ying.
import { useEffect, useRef } from "react";
import "./reading-tracker-logo.js";

export default function ReadingLogo({ size = 36, progress, variant = "mark", theme = "dark", focusable = false, onTurn, className }) {
  const ref = useRef(null);

  useEffect(() => {
    const el = ref.current;
    if (!el || !onTurn) return undefined;
    const handle = (e) => onTurn(e.detail.progress);
    el.addEventListener("logoturn", handle);
    return () => el.removeEventListener("logoturn", handle);
  }, [onTurn]);

  const extra = {};
  if (progress != null) extra.progress = String(Math.max(0, Math.min(1, progress)));
  if (focusable) extra.focusable = "";

  return <reading-tracker-logo ref={ref} size={size} variant={variant} theme={theme} className={className} {...extra} />;
}
