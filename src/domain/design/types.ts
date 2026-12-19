// Contract (04 §3.1), frozen at G0. Owned by the Integrator: changes go through the 06 §5 protocol.
// The design is everything in the Shareable URL (02 §1), grouped by panel. Percentages are the source of truth;
// painter factors are derived in toPainterOptions (02 §2).

export type DesignStyle = 'dates' | 'months';
export type HeaderLabelType = 'days' | 'months';
export type HeaderLabelFormat = 'full' | 'mid' | 'minimal';
export type DateFormat = 'full' | 'minimal' | 'ordinal';
/** `#RGB`, `#RGBA`, `#RRGGBB` or `#RRGGBBAA`, any case. Validated by the field decoders at the URL boundary. */
export type HexColor = `#${string}`;

export type Design = {
  readonly style: DesignStyle;
  /** `radiusDivisor`: corner radius = size / divisor, 3.6–20. 20 means square corners. */
  readonly background: { readonly color: HexColor; readonly radiusDivisor: number };
  readonly header: {
    readonly enabled: boolean;
    readonly color: HexColor;
    readonly heightPercent: number;
  };
  readonly headerLabel: {
    readonly enabled: boolean;
    readonly color: HexColor;
    readonly type: HeaderLabelType;
    readonly format: HeaderLabelFormat;
    readonly font: string;
    readonly sizePercent: number;
  };
  readonly date: {
    readonly color: HexColor;
    readonly format: DateFormat;
    readonly font: string;
    readonly sizePercent: number;
  };
  readonly outline: {
    readonly enabled: boolean;
    readonly color: HexColor;
    readonly widthPercent: number;
  };
};

/** The grouped parts of a design that `setPart` patches (everything except `style`). */
export type DesignPart = Exclude<keyof Design, 'style'>;

export type DecodeResult = {
  readonly design: Design;
  /** One line per field that fell back to its default, or was otherwise corrected. */
  readonly warnings: readonly string[];
  /** 1 for legacy links (no `v`), 2 for links the new app writes (ADR-006). */
  readonly schemaVersion: 1 | 2;
};

/** constraints.ts. Applies the cross-field rules, e.g. Q4: `minimal` only for dates + days. */
export type NormalizeDesign = (design: Design) => Design;

/** codec.ts. Never throws: bad fields fall back to their defaults and add a warning (ADR-006). */
export type DecodeDesign = (params: URLSearchParams) => DecodeResult;

/** codec.ts. Writes `v=2` plus every legacy key, in legacy order (02 §8, ADR-006). */
export type EncodeDesign = (design: Design) => URLSearchParams;
