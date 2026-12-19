// Contract (04 §3.5, ADR-010), frozen at G0. Owned by the Integrator: changes go through the 06 §5 protocol.
// The legacy events (02 §13) renamed to GA4 snake_case (WS2-11), with the Q9 labels fixed.

import type {
  DateFormat,
  DesignStyle,
  HeaderLabelFormat,
  HeaderLabelType,
  HexColor
} from '@/domain/design/types';

/** For events that carry nothing beyond their name: call `track('use_app', {})`. */
export type NoParams = Readonly<Record<string, never>>;

/** The designer panels whose colour can change (02 §11). */
export type CustomisedElement = 'background' | 'date' | 'header' | 'header_label' | 'outline';

/** The design behind a generated pack, flattened for GA4. A colour is `'disabled'` when its element is switched off. */
export type IconsGeneratedParams = {
  readonly year: number;
  readonly design_style: DesignStyle;
  readonly include_blanks: boolean;
  readonly locale: string;
  readonly icon_count: number;
  readonly background_colour: HexColor;
  readonly border_radius: number;
  readonly date_colour: HexColor;
  readonly date_format: DateFormat;
  readonly date_font: string;
  readonly date_size: number;
  readonly header_colour: HexColor | 'disabled';
  readonly header_size: number;
  readonly header_label_colour: HexColor | 'disabled';
  readonly header_label_type: HeaderLabelType;
  readonly header_label_format: HeaderLabelFormat;
  readonly header_label_font: string;
  readonly header_label_size: number;
  readonly outline_colour: HexColor | 'disabled';
  readonly outline_width: number;
};

export type EventParams = {
  /** Landing: final CTA "Start Designing Now". */
  readonly start_designing: NoParams;
  /** Landing: nav "Use App". */
  readonly use_app: NoParams;
  /** Landing: hero "Get Started". */
  readonly get_started: NoParams;
  readonly signup_attempted: NoParams;
  readonly signup_completed: NoParams;
  readonly visit_community: { readonly source: 'landing' | 'success_dialog' };
  readonly icons_generated: IconsGeneratedParams;
  readonly custom_font_added: NoParams;
  /** Sent when a colour is committed, not while dragging (WS5b-08). */
  readonly colour_changed: { readonly element: CustomisedElement; readonly colour: HexColor };
  readonly paypal_clicked: NoParams;
};

export type EventName = keyof EventParams;

/** Legacy `timing_complete` labels (02 §13). */
export type TimingName =
  | 'generation_duration'
  | 'zip_duration'
  | 'download_duration'
  | 'total_duration'
  | 'detect_fonts_duration';

export type AnalyticsPort = {
  track<E extends EventName>(name: E, params: EventParams[E]): void;
  timing(name: TimingName, ms: number): void;
};
