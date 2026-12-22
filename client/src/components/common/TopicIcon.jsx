import {
  Braces,
  Cpu,
  Database,
  Hash,
  Layers,
  Palette,
  Server,
  ShieldCheck,
  Terminal,
  Workflow,
} from 'lucide-react';

const TOPIC_STYLES = {
  javascript: { icon: Braces, bg: '#FEF3C7', color: '#92400E', border: '#FDE68A' },
  typescript: { icon: Braces, bg: '#E0F2FE', color: '#075985', border: '#BAE6FD' },
  react: { icon: Layers, bg: '#E0F2FE', color: '#0369A1', border: '#BAE6FD' },
  nodejs: { icon: Server, bg: '#DCFCE7', color: '#166534', border: '#BBF7D0' },
  express: { icon: Terminal, bg: '#F3F4F6', color: '#1F2937', border: '#E5E7EB' },
  mongodb: { icon: Database, bg: '#DCFCE7', color: '#14532D', border: '#86EFAC' },
  css: { icon: Palette, bg: '#F3E8FF', color: '#6B21A8', border: '#E9D5FF' },
  security: { icon: ShieldCheck, bg: '#FEE2E2', color: '#991B1B', border: '#FECACA' },
  devops: { icon: Workflow, bg: '#EEF2FF', color: '#3730A3', border: '#C7D2FE' },
  ai: { icon: Cpu, bg: '#FCE7F3', color: '#9D174D', border: '#FBCFE8' },
};

export const getTopicMeta = (slug = '') => {
  const key = String(slug || '').toLowerCase().trim();
  return (
    TOPIC_STYLES[key] || {
      icon: Hash,
      bg: '#EEF2FF',
      color: '#4338CA',
      border: '#C7D2FE',
    }
  );
};

export const TopicIcon = ({ slug = '', size = 20 }) => {
  const { icon: Icon, bg, color, border } = getTopicMeta(slug);
  return (
    <span
      className="tag-icon-box"
      style={{ backgroundColor: bg, color, border: `1px solid ${border}` }}
      aria-hidden="true"
    >
      <Icon size={size} />
    </span>
  );
};

export default TopicIcon;
