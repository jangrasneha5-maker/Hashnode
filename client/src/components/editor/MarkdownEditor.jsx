import { useRef, useState } from 'react';
import {
  Bold,
  Code,
  FileCode2,
  Heading2,
  Italic,
  Link as LinkIcon,
  List,
  ListOrdered,
  Quote,
} from 'lucide-react';
import MarkdownPreview from './MarkdownPreview';
import { countWords, estimateReadingTime } from '../../utils/formatters';

const SNIPPETS = [
  { label: 'Heading 2', icon: Heading2, before: '## ', after: '', placeholder: 'Section heading' },
  { label: 'Bold', icon: Bold, before: '**', after: '**', placeholder: 'bold text' },
  { label: 'Italic', icon: Italic, before: '*', after: '*', placeholder: 'italic text' },
  { label: 'Quote', icon: Quote, before: '> ', after: '', placeholder: 'Quoted insight' },
  { label: 'Bullet list', icon: List, before: '- ', after: '', placeholder: 'List item' },
  { label: 'Numbered list', icon: ListOrdered, before: '1. ', after: '', placeholder: 'First item' },
  { label: 'Link', icon: LinkIcon, before: '[', after: '](https://example.com)', placeholder: 'link text' },
  { label: 'Inline code', icon: Code, before: '`', after: '`', placeholder: 'code' },
  {
    label: 'Code block',
    icon: FileCode2,
    before: '```javascript\n',
    after: '\n```',
    placeholder: "console.log('Hello, Hashnode!');",
  },
];

export const MarkdownEditor = ({ value, onChange, hasError = false }) => {
  const [mode, setMode] = useState('split');
  const textareaRef = useRef(null);

  const words = countWords(value);
  const chars = value.length;
  const readTime = estimateReadingTime(value);

  const insertSnippet = ({ before, after, placeholder }) => {
    const textarea = textareaRef.current;
    if (!textarea) {
      onChange(`${value}${before}${placeholder}${after}`);
      return;
    }

    const start = textarea.selectionStart;
    const end = textarea.selectionEnd;
    const selected = value.slice(start, end) || placeholder;
    const nextValue = `${value.slice(0, start)}${before}${selected}${after}${value.slice(end)}`;
    onChange(nextValue);

    requestAnimationFrame(() => {
      textarea.focus();
      const cursorStart = start + before.length;
      const cursorEnd = cursorStart + selected.length;
      textarea.setSelectionRange(cursorStart, cursorEnd);
    });
  };

  return (
    <div className={`md-editor ${hasError ? 'form-input-error' : ''}`}>
      <div className="md-editor-toolbar">
        <div className="md-toolbar-group" role="toolbar" aria-label="Markdown formatting">
          {SNIPPETS.map((snippet) => {
            const Icon = snippet.icon;
            return (
              <button
                key={snippet.label}
                type="button"
                className="md-tool-btn"
                title={snippet.label}
                aria-label={snippet.label}
                onClick={() => {
                  if (mode === 'preview') setMode('split');
                  insertSnippet(snippet);
                }}
              >
                <Icon size={15} aria-hidden="true" />
              </button>
            );
          })}
        </div>

        <div className="md-mode-tabs" role="tablist" aria-label="Editor view mode">
          <button
            type="button"
            role="tab"
            aria-selected={mode === 'write'}
            className={`md-mode-tab ${mode === 'write' ? 'active' : ''}`}
            onClick={() => setMode('write')}
          >
            Write
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={mode === 'split'}
            className={`md-mode-tab ${mode === 'split' ? 'active' : ''}`}
            onClick={() => setMode('split')}
          >
            Split
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={mode === 'preview'}
            className={`md-mode-tab ${mode === 'preview' ? 'active' : ''}`}
            onClick={() => setMode('preview')}
          >
            Preview
          </button>
        </div>
      </div>

      <div className={`md-editor-panes ${mode === 'split' ? 'split' : ''}`}>
        {mode !== 'preview' && (
          <textarea
            ref={textareaRef}
            id="post-content"
            className="md-textarea"
            aria-label="Markdown content"
            placeholder={
              'Tell your engineering story in Markdown…\n\n## Example Section\nShare syntax-highlighted code with fenced blocks:\n\n```javascript\nconst greet = (name) => `Hello, ${name}!`;\n```'
            }
            value={value}
            onChange={(e) => onChange(e.target.value)}
          />
        )}

        {mode !== 'write' && (
          <div className={`md-preview-pane ${mode === 'preview' ? 'md-preview-only' : ''}`}>
            <MarkdownPreview content={value} />
          </div>
        )}
      </div>

      <div className="md-status-bar">
        <span>Markdown · GitHub Flavored (GFM) supported</span>
        <span>
          {words} {words === 1 ? 'word' : 'words'} · {chars} chars · {readTime}
        </span>
      </div>
    </div>
  );
};

export default MarkdownEditor;
