import { Link } from 'react-router-dom';
import { Hourglass } from 'lucide-react';
import EmptyState from './EmptyState';

export default function PlaceholderPage({ title }) {
  return (
    <div className="neu">
      <EmptyState
        icon={Hourglass}
        title={`${title} is coming soon`}
        message="We are building this section next."
        action={
          <Link to="/dashboard" className="btn-soft inline-block">
            Back to Dashboard
          </Link>
        }
      />
    </div>
  );
}