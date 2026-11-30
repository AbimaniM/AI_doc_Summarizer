export default function ProgressBar({ file, percentage }) {
  const rounded = Math.round(percentage || 0);

  return (
    <div className="mb-2">
      <div className="d-flex justify-content-between small text-muted mb-1">
        <span className="text-truncate" style={{ maxWidth: '80%' }}>
          Downloading: {file}
        </span>
        <span>{rounded}%</span>
      </div>
      <div className="progress" style={{ height: '8px' }}>
        <div
          className="progress-bar progress-bar-striped progress-bar-animated bg-primary"
          role="progressbar"
          style={{ width: `${rounded}%` }}
          aria-valuenow={rounded}
          aria-valuemin="0"
          aria-valuemax="100"
        />
      </div>
    </div>
  );
}