import type { ToPainterOptions } from '@/render/painter/types';

// STUB(WS1): a straight mapping without the legacy rounding, the radius rule or the Q1 fix. WS1-06 implements 02 §2–§3.
export const toPainterOptions: ToPainterOptions = (design, size) => ({
  size,
  designStyle: design.style,
  headerLabelType: design.headerLabel.type,
  backgroundColor: design.background.color,
  borderRadius: design.background.radiusDivisor,
  isHeaderActive: design.header.enabled,
  headerColor: design.header.color,
  headerHeight: 100 / design.header.heightPercent,
  isHeaderLabelActive: design.headerLabel.enabled,
  headerLabelColor: design.headerLabel.color,
  headerLabelFormat: design.headerLabel.format,
  headerLabelFontSize: 100 / design.headerLabel.sizePercent,
  headerLabelFont: design.headerLabel.font,
  dateColor: design.date.color,
  dateFormat: design.date.format,
  dateFontSize: 100 / design.date.sizePercent,
  dateFont: design.date.font,
  isOutlineActive: design.outline.enabled,
  outlineColor: design.outline.color,
  outlineWidth: design.outline.widthPercent
});
