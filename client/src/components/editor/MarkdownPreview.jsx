import { useState } from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { Prism as SyntaxHighlighter } from 'react-syntax-highlighter';
import { oneDark } from 'react-syntax-highlighter/dist/esm/styles/prism';
import { Check, Copy } from 'lucide-react';
import { sanitizeMarkdownUrl, slugifyHeading } from '../../utils/formatters';

const extractNodeText = (children) => {
  if (typeof children === 'string' || typeof children === 'number') return String(children);
  if (Array.isArray(children)) return children.map(extractNodeText).join('');
  if (children?.props?.children) return extractNodeText(children.props.children);
  return '';
};

const CodeBlock = ({ language, value }) => {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      setCopied(false);
    }
  };

  return (
    <div className="code-block-wrapper">
      <div className="code-block-header">
        <span className="code-header-left">
          <span className="code-window-dots" aria-hidden="true">
            <span className="code-window-dot" />
            <span className="code-window-dot" />
            <span className="code-window-dot" />
          </span>
          <span>{language || 'text'}</span>
        </span>
        <button
          type="button"
          className="code-copy-btn"
          onClick={handleCopy}
          aria-label="Copy code snippet"
        >
          {copied ? (
            <>
              <Check size={13} aria-hidden="true" />
              Copied
            </>
          ) : (
            <>
              <Copy size={13} aria-hidden="true" />
              Copy
            </>
          )}
        </button>
      </div>
      <SyntaxHighlighter
        style={oneDark}
        language={language || 'text'}
        PreTag="div"
        customStyle={{
          margin: 0,
          borderRadius: 0,
          background: '#11131a',
          padding: '1.15rem 1.25rem',
        }}
        codeTagProps={{
          style: {
            fontFamily: 'var(--font-mono)',
          },
        }}
      >
        {value}
      </SyntaxHighlighter>
    </div>
  );
};

export const MarkdownPreview = ({
  content = '',
  emptyText = 'Preview will appear here as you write…',
}) => {
  if (!content || !content.trim()) {
    return <p className="md-preview-empty">{emptyText}</p>;
  }

  const headingCounts = new Map();
  const makeHeadingId = (children) => {
    const base = slugifyHeading(extractNodeText(children)) || 'section';
    const count = headingCounts.get(base) || 0;
    headingCounts.set(base, count + 1);
    return count === 0 ? base : `${base}-${count + 1}`;
  };

  return (
    <div className="markdown-body">
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        urlTransform={(url) => sanitizeMarkdownUrl(url)}
        components={{
          // Note: raw HTML is intentionally NOT parsed (no rehype-raw) to prevent XSS.
          h2({ children, ...props }) {
            return (
              <h2 id={makeHeadingId(children)} {...props}>
                {children}
              </h2>
            );
          },
          h3({ children, ...props }) {
            return (
              <h3 id={makeHeadingId(children)} {...props}>
                {children}
              </h3>
            );
          },
          code({ className, children, node, ...props }) {
            const match = /language-([\w+-]+)/.exec(className || '');
            const text = String(children).replace(/\n$/, '');
            const isBlock =
              Boolean(match) ||
              text.includes('\n') ||
              (node?.position && node.position.start.line !== node.position.end.line);

            if (isBlock) {
              return <CodeBlock language={match ? match[1] : 'text'} value={text} />;
            }

            return (
              <code className="inline-code" {...props}>
                {children}
              </code>
            );
          },
          pre({ children }) {
            return <>{children}</>;
          },
          a({ href, children, ...props }) {
            const safeHref = sanitizeMarkdownUrl(href || '');
            if (!safeHref) {
              return <span>{children}</span>;
            }
            const isExternal = safeHref.startsWith('http://') || safeHref.startsWith('https://');
            return (
              <a
                href={safeHref}
                {...(isExternal ? { target: '_blank', rel: 'noopener noreferrer' } : {})}
                {...props}
              >
                {children}
              </a>
            );
          },
          img({ src, alt }) {
            const safeSrc = sanitizeMarkdownUrl(src || '');
            if (!safeSrc || (!safeSrc.startsWith('http://') && !safeSrc.startsWith('https://'))) {
              return null;
            }
            return <img src={safeSrc} alt={alt || 'Article image'} loading="lazy" />;
          },
        }}
      >
        {content}
      </ReactMarkdown>
    </div>
  );
};

export default MarkdownPreview;
