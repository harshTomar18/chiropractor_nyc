import { Link, useLocation } from 'react-router-dom';
import { MessageSquare, Sparkles } from 'lucide-react';

export default function FloatingChatButton() {
  const { pathname } = useLocation();
  if (pathname === '/assistant') return null;

  return (
    <Link
      to="/assistant"
      className="floating-ai-btn"
      aria-label="Open Chiropractor NYC AI Care Assistant"
    >
      <Sparkles size={16} aria-hidden="true" />
      <span>Ask AI Care</span>
      <MessageSquare size={15} aria-hidden="true" />
    </Link>
  );
}
