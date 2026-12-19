import React from 'react';

// Renderizador Markdown leve e seguro: produz elementos React (nunca HTML cru),
// então não abre brecha de XSS em mensagens vindas do modelo.

function safeUrl(url) {
  const v = String(url || '').trim();
  return /^(https?:\/\/|mailto:|#|\/|\.\/|\.\.\/)/i.test(v) ? v : '';
}

function openLink(event, url) {
  const external = typeof window !== 'undefined' && window.fastx?.openExternal;
  if (external) {
    event.preventDefault();
    Promise.resolve(external(url)).catch(() => {});
  }
}

function renderInline(text, prefix = 'x') {
  const out = [];
  const source = String(text ?? '');
  const pattern = /(\*\*[^*\n]+\*\*|__[^_\n]+__|\*[^*\n]+\*|_[^_\n]+_|~~[^~\n]+~~|`[^`\n]+`|\[[^\]\n]+\]\([^\s)]+\))/g;
  let last = 0;
  let match;
  let i = 0;
  while ((match = pattern.exec(source)) !== null) {
    if (match.index > last) out.push(source.slice(last, match.index));
    const token = match[0];
    const key = `${prefix}-${i++}`;
    if (/^\*\*/.test(token) || /^__/.test(token)) {
      out.push(<strong key={key}>{renderInline(token.slice(2, -2), key)}</strong>);
    } else if (/^~~/.test(token)) {
      out.push(<del key={key}>{renderInline(token.slice(2, -2), key)}</del>);
    } else if (/^`/.test(token)) {
      out.push(<code key={key}>{token.slice(1, -1)}</code>);
    } else if (/^\[/.test(token)) {
      const split = /^\[([^\]]+)\]\(([^\s)]+)\)$/.exec(token);
      const url = safeUrl(split?.[2]);
      if (url) {
        out.push(<a key={key} href={url} target="_blank" rel="noreferrer" onClick={(e) => openLink(e, url)}>{renderInline(split?.[1] || '', key)}</a>);
      } else {
        out.push(token);
      }
    } else {
      out.push(<em key={key}>{renderInline(token.slice(1, -1), key)}</em>);
    }
    last = match.index + token.length;
  }
  if (last < source.length) out.push(source.slice(last));
  return out;
}

// --- Tabelas (GFM): | a | b | / |---|---| / | 1 | 2 | ---
function splitTableRow(line) {
  let s = String(line ?? '').trim();
  if (s.startsWith('|')) s = s.slice(1);
  if (s.endsWith('|') && !s.endsWith('\\|')) s = s.slice(0, -1);
  const cells = [];
  let cur = '';
  let inCode = false;
  for (let idx = 0; idx < s.length; idx += 1) {
    const ch = s[idx];
    if (ch === '\\' && s[idx + 1] === '|') { cur += '|'; idx += 1; continue; }
    if (ch === '`') { inCode = !inCode; cur += ch; continue; }
    if (ch === '|' && !inCode) { cells.push(cur.trim()); cur = ''; continue; }
    cur += ch;
  }
  cells.push(cur.trim());
  return cells;
}

function isTableSeparator(line) {
  if (!line || !String(line).includes('-')) return false;
  const cells = splitTableRow(line);
  if (!cells.length) return false;
  return cells.every((c) => /^:?-{1,}:?$/.test(c.trim()));
}

function tableAlign(cell) {
  const c = String(cell ?? '').trim();
  const left = c.startsWith(':');
  const right = c.endsWith(':');
  if (left && right) return 'center';
  if (right) return 'right';
  if (left) return 'left';
  return null;
}

function isTableStart(lines, idx) {
  if (idx + 1 >= lines.length) return false;
  const header = lines[idx];
  if (!header || !header.includes('|')) return false;
  if (/^\s*```/.test(header)) return false;
  return isTableSeparator(lines[idx + 1]);
}

function paragraph(line, key) {
  const parts = String(line).split('\n');
  return (
    <p key={key}>
      {parts.map((part, index) => (
        <React.Fragment key={`${key}-l${index}`}>
          {index > 0 ? <br /> : null}
          {renderInline(part, `${key}-l${index}`)}
        </React.Fragment>
      ))}
    </p>
  );
}

export default function Markdown({ text }) {
  const lines = String(text ?? '').replace(/\r\n/g, '\n').split('\n');
  const blocks = [];
  let i = 0;
  let key = 0;

  while (i < lines.length) {
    const line = lines[i];

    if (/^\s*```/.test(line)) {
      const lang = line.replace(/^\s*```/, '').trim();
      const code = [];
      i += 1;
      while (i < lines.length && !/^\s*```/.test(lines[i])) {
        code.push(lines[i]);
        i += 1;
      }
      i += 1;
      blocks.push(
        <pre key={`b${key++}`} className="oc-md-pre">
          {lang ? <span className="oc-md-lang">{lang}</span> : null}
          <code>{code.join('\n')}</code>
        </pre>
      );
      continue;
    }

    const heading = /^\s*(#{1,6})\s+(.+)$/.exec(line);
    if (heading) {
      const level = Math.min(heading[1].length, 4);
      const Tag = `h${level}`;
      blocks.push(<Tag key={`b${key++}`}>{renderInline(heading[2], `b${key}`)}</Tag>);
      i += 1;
      continue;
    }

    if (isTableStart(lines, i)) {
      const blockKey = `b${key++}`;
      const headerCells = splitTableRow(lines[i]);
      const aligns = splitTableRow(lines[i + 1]).map(tableAlign);
      i += 2;
      const rows = [];
      while (i < lines.length && lines[i].trim() && lines[i].includes('|')
        && !/^\s*```/.test(lines[i])
        && !/^\s*#{1,6}\s+/.test(lines[i])) {
        rows.push(splitTableRow(lines[i]));
        i += 1;
      }
      const colCount = headerCells.length;
      blocks.push(
        <div key={blockKey} className="oc-md-table-wrap">
          <table className="oc-md-table">
            <thead>
              <tr>
                {headerCells.map((cell, ci) => (
                  <th key={ci} style={aligns[ci] ? { textAlign: aligns[ci] } : undefined}>
                    {renderInline(cell, `${blockKey}-th${ci}`)}
                  </th>
                ))}
              </tr>
            </thead>
            {rows.length ? (
              <tbody>
                {rows.map((row, ri) => (
                  <tr key={ri}>
                    {Array.from({ length: colCount }).map((_, ci) => (
                      <td key={ci} style={aligns[ci] ? { textAlign: aligns[ci] } : undefined}>
                        {renderInline(row[ci] || '', `${blockKey}-td${ri}-${ci}`)}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            ) : null}
          </table>
        </div>
      );
      continue;
    }

    if (/^\s*(?:---+|\*\*\*+|___+)\s*$/.test(line)) {
      blocks.push(<hr key={`b${key++}`} />);
      i += 1;
      continue;
    }

    const bullet = /^\s*([-*+]|\d+[.)])\s+(.+)$/.exec(line);
    if (bullet) {
      const ordered = /\d/.test(bullet[1]);
      const items = [];
      while (i < lines.length) {
        const row = /^\s*([-*+]|\d+[.)])\s+(.+)$/.exec(lines[i]);
        if (!row || /\d/.test(row[1]) !== ordered) break;
        items.push(<li key={`b${key++}-li${items.length}`}>{renderInline(row[2], `li${items.length}`)}</li>);
        i += 1;
      }
      blocks.push(ordered
        ? <ol key={`b${key++}`}>{items}</ol>
        : <ul key={`b${key++}`}>{items}</ul>);
      continue;
    }

    if (/^\s*>\s?/.test(line)) {
      const quote = [];
      while (i < lines.length && /^\s*>\s?/.test(lines[i])) {
        quote.push(lines[i].replace(/^\s*>\s?/, ''));
        i += 1;
      }
      blocks.push(<blockquote key={`b${key++}`}>{paragraph(quote.join('\n'), `q${key}`)}</blockquote>);
      continue;
    }

    if (!line.trim()) {
      i += 1;
      continue;
    }

    const para = [line];
    i += 1;
    while (i < lines.length && lines[i].trim()
      && !/^\s*```/.test(lines[i])
      && !/^\s*#{1,6}\s+/.test(lines[i])
      && !/^\s*([-*+]|\d+[.)])\s+/.test(lines[i])
      && !/^\s*>\s?/.test(lines[i])
      && !isTableStart(lines, i)
      && !/^\s*(?:---+|\*\*\*+|___+)\s*$/.test(lines[i])) {
      para.push(lines[i]);
      i += 1;
    }
    blocks.push(paragraph(para.join('\n'), `b${key++}`));
  }

  return <div className="oc-md">{blocks}</div>;
}
