const stripMarkdown = (markdown) => {
  return String(markdown || '')
    // Remove fenced code blocks
    .replace(/```[\s\S]*?```/g, ' ')
    // Remove inline code backticks while keeping text
    .replace(/`([^`]+)`/g, '$1')
    // Remove images ![alt](url)
    .replace(/!\[([^\]]*)\]\([^)]*\)/g, '$1')
    // Convert links [text](url) to text
    .replace(/\[([^\]]+)\]\([^)]*\)/g, '$1')
    // Remove headings, blockquotes, list markers
    .replace(/^\s{0,3}(#{1,6}|>|\*|-|\+|\d+\.)\s+/gm, '')
    // Remove emphasis/strikethrough symbols
    .replace(/[*_~]+/g, '')
    // Remove horizontal rules
    .replace(/^[-*_]{3,}$/gm, ' ')
    // Collapse whitespace
    .replace(/\s+/g, ' ')
    .trim();
};

const generateExcerpt = (content, customExcerpt = '', maxLength = 250) => {
  const source = String(customExcerpt || '').trim() || stripMarkdown(content);
  if (source.length <= maxLength) {
    return source;
  }

  const truncated = source.slice(0, maxLength - 1).trim();
  const lastSpace = truncated.lastIndexOf(' ');
  const cleanCut = lastSpace > maxLength * 0.6 ? truncated.slice(0, lastSpace) : truncated;
  return `${cleanCut.replace(/[.,;:!?-]+$/, '')}…`;
};

module.exports = { stripMarkdown, generateExcerpt };
