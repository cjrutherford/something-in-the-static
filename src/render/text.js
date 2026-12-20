// Canvas text helpers.

export function wrapLines(ctx, text, maxWidth, font) {
  const previous = ctx.font;
  ctx.font = font;
  const words = String(text).split(/\s+/);
  const lines = [];
  let line = '';
  for (const word of words) {
    const test = line ? `${line} ${word}` : word;
    if (ctx.measureText(test).width > maxWidth && line) {
      lines.push(line);
      line = word;
    } else {
      line = test;
    }
  }
  if (line) lines.push(line);
  ctx.font = previous;
  return lines;
}

// Card body text at 11px, cut to maxLines with an ellipsis.
export function fitLines(ctx, text, maxWidth, maxLines) {
  const lines = wrapLines(ctx, text || '', maxWidth, '11px Courier New, monospace');
  if (lines.length > maxLines) {
    lines.length = maxLines;
    lines[maxLines - 1] += '…';
  }
  return lines.length ? lines : [''];
}
