export type PlaybookBlockKind =
  | 'heading'
  | 'meta'
  | 'tag_section'
  | 'step'
  | 'condition'
  | 'loop'
  | 'break_condition'
  | 'on_max_iterations'
  | 'branch'
  | 'divider'
  | 'text';

export interface PlaybookBlock {
  kind: PlaybookBlockKind;
  tagName?: string;
  label?: string;
  attrs?: Record<string, string>;
  content: string;
  depth: number;
}

function parseAttrs(raw: string): Record<string, string> {
  const attrs: Record<string, string> = {};
  const re = /([a-z_]+)\s*=\s*"([^"]*)"/gi;
  let match: RegExpExecArray | null;
  while ((match = re.exec(raw)) !== null) {
    const key = match[1];
    const value = match[2];
    if (key) {
      attrs[key.toLowerCase()] = value ?? '';
    }
  }
  return attrs;
}

const SECTION_TAGS = new Set([
  'role_and_context',
  'strict_handshake',
  'operating_rules',
  'workflow',
  'output_format',
]);

/**
 * Parses compiled MochiFlow Markdown (both hybrid_xml and pure_markdown)
 * into visible badge blocks so semantic tags like <step> and <loop> are
 * highlighted cleanly rather than stripped/hidden by an HTML renderer.
 */
export function parsePlaybookBlocks(markdown: string): PlaybookBlock[] {
  const lines = markdown.split(/\r?\n/);
  const blocks: PlaybookBlock[] = [];
  let depth = 0;
  let activeTag: {
    tagName: string;
    attrs: Record<string, string>;
    lines: string[];
    depth: number;
  } | null = null;

  const flushActiveText = () => {
    if (!activeTag) return;
    const text = activeTag.lines.join('\n').trim();
    if (text.length > 0) {
      const kind: PlaybookBlockKind =
        activeTag.tagName === 'step'
          ? 'step'
          : activeTag.tagName === 'break_condition'
            ? 'break_condition'
            : activeTag.tagName === 'on_max_iterations'
              ? 'on_max_iterations'
              : 'tag_section';
      blocks.push({
        kind,
        tagName: activeTag.tagName,
        label: activeTag.attrs.id
          ? `${activeTag.attrs.id}${activeTag.attrs.title ? ` · ${activeTag.attrs.title}` : ''}`
          : activeTag.tagName,
        attrs: activeTag.attrs,
        content: text,
        depth: activeTag.depth,
      });
    }
    activeTag = null;
  };

  for (const rawLine of lines) {
    const trimmed = rawLine.trim();
    if (!trimmed) {
      if (activeTag) activeTag.lines.push('');
      continue;
    }

    // Inline self-closing branch tag
    const branchMatch = /^<branch\b([^>]*)\/>$/i.exec(trimmed);
    if (branchMatch) {
      flushActiveText();
      const attrs = parseAttrs(branchMatch[1] ?? '');
      blocks.push({
        kind: 'branch',
        tagName: 'branch',
        label: attrs.label ?? 'branch',
        attrs,
        content: `${attrs.if ?? ''} → ${attrs.next ?? ''}`.trim(),
        depth,
      });
      continue;
    }

    // Inline single-line open+close tag e.g. <break_condition>...</break_condition>
    const singleLineMatch = /^<([a-z_]+)\b([^>]*)>([\s\S]*?)<\/\1>$/i.exec(trimmed);
    if (singleLineMatch) {
      flushActiveText();
      const tag = (singleLineMatch[1] ?? '').toLowerCase();
      const attrs = parseAttrs(singleLineMatch[2] ?? '');
      const inner = (singleLineMatch[3] ?? '').trim();
      const kind: PlaybookBlockKind =
        tag === 'break_condition'
          ? 'break_condition'
          : tag === 'on_max_iterations'
            ? 'on_max_iterations'
            : 'tag_section';
      blocks.push({
        kind,
        tagName: tag,
        label: tag,
        attrs,
        content: inner,
        depth,
      });
      continue;
    }

    // Opening tag
    const openMatch = /^<([a-z_]+)\b([^>]*)>$/i.exec(trimmed);
    if (openMatch) {
      const tag = (openMatch[1] ?? '').toLowerCase();
      const attrs = parseAttrs(openMatch[2] ?? '');
      if (SECTION_TAGS.has(tag) || tag === 'condition' || tag === 'loop') {
        flushActiveText();
        blocks.push({
          kind: tag === 'condition' ? 'condition' : tag === 'loop' ? 'loop' : 'tag_section',
          tagName: tag,
          label:
            tag === 'loop'
              ? `${attrs.id ?? 'LOOP'} · ${attrs.title ?? ''} (Max ${attrs.max_iterations ?? '?'})`
              : tag === 'condition'
                ? `${attrs.id ?? 'COND'} · ${attrs.title ?? ''}`
                : tag,
          attrs,
          content: '',
          depth,
        });
        depth++;
        continue;
      }
      if (tag === 'step') {
        flushActiveText();
        activeTag = { tagName: tag, attrs, lines: [], depth };
        continue;
      }
    }

    // Closing tag
    const closeMatch = /^<\/([a-z_]+)>$/i.exec(trimmed);
    if (closeMatch) {
      const tag = (closeMatch[1] ?? '').toLowerCase();
      if (activeTag && activeTag.tagName === tag) {
        flushActiveText();
        continue;
      }
      if (SECTION_TAGS.has(tag) || tag === 'condition' || tag === 'loop') {
        flushActiveText();
        depth = Math.max(0, depth - 1);
        continue;
      }
    }

    if (activeTag) {
      activeTag.lines.push(trimmed);
      continue;
    }

    if (trimmed === '---') {
      blocks.push({ kind: 'divider', content: '', depth });
    } else if (trimmed.startsWith('### ')) {
      blocks.push({ kind: 'heading', label: 'h3', content: trimmed.slice(4), depth });
    } else if (trimmed.startsWith('## ')) {
      blocks.push({ kind: 'heading', label: 'h2', content: trimmed.slice(3), depth });
    } else if (trimmed.startsWith('# ')) {
      blocks.push({ kind: 'heading', label: 'h1', content: trimmed.slice(2), depth });
    } else if (trimmed.startsWith('> ')) {
      blocks.push({ kind: 'meta', content: trimmed.slice(2), depth });
    } else {
      blocks.push({ kind: 'text', content: trimmed, depth });
    }
  }

  flushActiveText();
  return blocks;
}
