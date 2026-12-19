export type BrandName = 'reddit' | 'paypal';

export type BrandIconProps = {
  readonly name: BrandName;
  /** Accessible name. Without it the icon is decorative (`aria-hidden`), for use next to visible text. */
  readonly title?: string | undefined;
  /** Width and height in px. Default 24. */
  readonly size?: number | undefined;
};

// STUB(WS3): a placeholder circle. WS3-03 draws the Reddit and PayPal marks as local SVGs (ADR-003).
const BrandIcon = ({ name, title, size = 24 }: BrandIconProps) => {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      data-brand={name}
      role={title ? 'img' : undefined}
      aria-label={title}
      aria-hidden={title ? undefined : true}
    >
      <circle cx="12" cy="12" r="11" fill="currentColor" />
    </svg>
  );
};

export default BrandIcon;
