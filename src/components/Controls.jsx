export default function Controls({ onApprove, onReject, onUndo, canUndo, disabled }) {
  return (
    <div className="controls">
      <button
        className="btn btn-no"
        onClick={onReject}
        disabled={disabled}
        title="Reject (← or N)"
      >
        <span className="btn-icon">✕</span>
        <span className="btn-label">NO</span>
      </button>

      <div className="controls-center">
        <button
          className="btn btn-undo"
          onClick={onUndo}
          disabled={disabled || !canUndo}
          title="Undo (Z)"
        >
          <span className="btn-icon">↩</span>
          <span className="btn-label">UNDO</span>
        </button>
        <div className="shortcuts-hint">← N &nbsp;|&nbsp; Z &nbsp;|&nbsp; Y →</div>
      </div>

      <button
        className="btn btn-yes"
        onClick={onApprove}
        disabled={disabled}
        title="Approve (→ or Y)"
      >
        <span className="btn-icon">✓</span>
        <span className="btn-label">YES</span>
      </button>
    </div>
  );
}
