export default function Loading() {
  return (
    <div aria-busy="true" aria-label="Loading workspace" className="loading-stack">
      <div className="skeleton" style={{ height: 50, width: '40%' }} />
      <div className="skeleton" style={{ height: 130 }} />
      <div className="skeleton" style={{ height: 300 }} />
    </div>
  );
}
