/**
 * Responsive Canvas Text & Layout Helper (v1.9.1)
 * Prevents text overflow and image/text overlap in Canvas 2D overlays.
 */

export function fitFontSize(
  ctx,
  text,
  {
    maxWidth,
    maxFontSize = 26,
    minFontSize = 12,
    weight = '800',
    family = 'system-ui, sans-serif',
  } = {}
) {
  let size = maxFontSize;
  const str = String(text ?? '');
  while (size > minFontSize) {
    ctx.font = `${weight} ${size}px ${family}`;
    const width = ctx.measureText ? ctx.measureText(str).width : str.length * size * 0.58;
    if (width <= maxWidth) break;
    size -= 1;
  }
  ctx.font = `${weight} ${size}px ${family}`;
  return size;
}

export function wrapText(ctx, text, maxWidth, maxLines = 2) {
  const words = String(text ?? '').trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return [];
  const lines = [];
  let current = words[0];

  for (let i = 1; i < words.length; i++) {
    const candidate = `${current} ${words[i]}`;
    const w = ctx.measureText ? ctx.measureText(candidate).width : candidate.length * 10;
    if (w <= maxWidth) {
      current = candidate;
    } else {
      lines.push(current);
      current = words[i];
      if (lines.length >= maxLines - 1) {
        const rest = words.slice(i).join(' ');
        lines.push(rest);
        return lines.slice(0, maxLines);
      }
    }
  }
  lines.push(current);
  return lines.slice(0, maxLines);
}

export function computeBossWarningLayout({ logicalWidth = 960, logicalHeight = 540, hasPortrait = true } = {}) {
  const boxW = Math.min(720, Math.round(logicalWidth * 0.78));
  const boxH = Math.min(264, Math.round(logicalHeight * 0.5));
  const boxX = Math.round((logicalWidth - boxW) / 2);
  const boxY = Math.round((logicalHeight - boxH) / 2);
  const pad = 24;

  if (!hasPortrait) {
    return {
      box: { x: boxX, y: boxY, w: boxW, h: boxH },
      portrait: null,
      textBox: {
        x: boxX + pad,
        y: boxY + pad,
        w: boxW - pad * 2,
        h: boxH - pad * 2,
        centerX: boxX + boxW / 2,
      },
    };
  }

  const portraitSize = Math.min(160, boxH - pad * 2);
  const portraitX = boxX + pad;
  const portraitY = boxY + Math.round((boxH - portraitSize) / 2);
  const gap = 24;
  const textX = portraitX + portraitSize + gap;
  const textW = boxX + boxW - pad - textX;

  return {
    box: { x: boxX, y: boxY, w: boxW, h: boxH },
    portrait: { x: portraitX, y: portraitY, w: portraitSize, h: portraitSize },
    textBox: {
      x: textX,
      y: boxY + pad,
      w: Math.max(120, textW),
      h: boxH - pad * 2,
      centerX: textX + Math.max(120, textW) / 2,
    },
  };
}
