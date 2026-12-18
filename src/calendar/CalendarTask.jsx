import { taskStatusLabels } from './eventUtils';
import './CalendarTask.css';

export default function CalendarTask({ task, showPrefix = false, showDetails = true }) {
  const className = `calendar-task calendar-task--${task.taskstatus.toLowerCase()}`;
  const content = (
    <>
      <strong>{showPrefix && 'TASK: '}{task.taskname || 'Untitled task'}</strong>
      {showDetails && (
        <span className="calendar-task-details">
          {taskStatusLabels[task.taskstatus]}{task.taskowner ? ` · ${task.taskowner}` : ''}
        </span>
      )}
    </>
  );

  return task.id != null ? (
    <a className={className} href={`/taskedit/${encodeURIComponent(task.id)}`} onClick={(event) => event.stopPropagation()}>
      {content}
    </a>
  ) : (
    <div className={className}>{content}</div>
  );
}
