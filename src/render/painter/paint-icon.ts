import type { PaintIcon } from '@/render/painter/types';

// STUB(WS1): a grey square with the date text in the middle. WS1-05 ports the legacy painter exactly (02 §4).
export const paintIcon: PaintIcon = (ctx, spec, options, formatter) => {
  const { width, height } = ctx.canvas;
  ctx.clearRect(0, 0, width, height);

  ctx.fillStyle = '#cccccc';
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(width, 0);
  ctx.lineTo(width, height);
  ctx.lineTo(0, height);
  ctx.closePath();
  ctx.fill();

  if (spec.kind === 'blank-weekday' || spec.kind === 'blank-month') return;

  ctx.fillStyle = '#000000';
  ctx.font = `${Math.round(options.size / 3)}px sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(
    formatter.dateText(spec.date, options.designStyle, options.dateFormat),
    width / 2,
    height / 2
  );
};
