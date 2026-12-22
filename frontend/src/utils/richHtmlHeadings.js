export function decodeHtmlEntities(str = '') {
  return String(str || '')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'");
}

export function formatRichHtml(raw = '') {
  let html = String(raw || '').trim();
  if (!html) return '';
  // Convert inline/newline Markdown headings (#, ##, ###) if pasted into Admin
  html = html
    .replace(/([^\n>])\s*(#{1,3}\s+)/g, '$1\n$2')
    .replace(/^###\s+(.+)$/gm, '<h3>$1</h3>')
    .replace(/^##\s+(.+)$/gm, '<h2>$1</h2>')
    .replace(/^#\s+(.+)$/gm, '<h2>$1</h2>');
  // If plain text without <p> tags, wrap paragraphs separated by blank lines
  if (!/<(p|h[1-6]|ul|ol|div)\b/i.test(html)) {
    html = html
      .split(/\r?\n\s*\r?\n/)
      .map((block) => `<p>${block.trim().replace(/\r?\n/g, '<br />')}</p>`)
      .join('');
  }
  return html;
}

export function extractAndAnchorHeadings(raw = '', prefix = 'sec-h') {
  const formatted = formatRichHtml(raw);
  if (!formatted) return { html: '', headings: [] };
  const headings = [];
  let idx = 0;
  const html = formatted.replace(/<h([1-3])([^>]*)>([\s\S]*?)<\/h\1>/gi, (full, level, attrs, inner) => {
    const plain = decodeHtmlEntities(
      String(inner || '')
        .replace(/<[^>]+>/g, ' ')
        .replace(/&nbsp;/gi, ' ')
        .replace(/\s+/g, ' ')
        .trim()
    );
    if (!plain) return full;
    const existingIdMatch = String(attrs || '').match(/\bid\s*=\s*["']([^"']+)["']/i);
    const id = existingIdMatch ? existingIdMatch[1] : `${prefix}-${idx}`;
    idx += 1;
    headings.push({ id, text: plain, level: Number(level) });
    if (existingIdMatch) return full;
    return `<h${level}${attrs} id="${id}">${inner}</h${level}>`;
  });
  return { html, headings };
}
