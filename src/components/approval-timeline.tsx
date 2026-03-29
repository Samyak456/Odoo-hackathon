export function ApprovalTimeline({
  stages,
}: {
  stages: Array<{
    id: string;
    label: string;
    approverName: string;
    status: string;
    comment?: string | null;
  }>;
}) {
  return (
    <div className="timeline">
      {stages.map((stage) => (
        <div key={stage.id} className={`timeline__item timeline__item--${stage.status.toLowerCase()}`}>
          <div className="timeline__dot" />
          <div>
            <strong>{stage.label}</strong>
            <div className="expense-meta">
              <span>{stage.approverName}</span>
              <span>{stage.status}</span>
            </div>
            {stage.comment ? <p>{stage.comment}</p> : null}
          </div>
        </div>
      ))}
    </div>
  );
}
