import { FileText } from 'lucide-react';

export const EmptyState = ({
  icon: Icon = FileText,
  title = 'Nothing here yet',
  description = '',
  action = null,
}) => (
  <div className="empty-state">
    <div className="empty-state-icon" aria-hidden="true">
      <Icon size={22} />
    </div>
    <h3 className="empty-state-title">{title}</h3>
    {description && <p className="empty-state-desc">{description}</p>}
    {action && <div>{action}</div>}
  </div>
);

export default EmptyState;
