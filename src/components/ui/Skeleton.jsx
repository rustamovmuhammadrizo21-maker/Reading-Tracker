export default function Skeleton({ height = "120px", width = "100%", borderRadius = "18px", style = {} }) {
  return (
    <div
      className="skeleton-box"
      style={{
        height,
        width,
        borderRadius,
        ...style
      }}
    />
  );
}