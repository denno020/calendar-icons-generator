// Contract (04 §3.5, ADR-010), frozen at G0. Owned by the Integrator: changes go through the 06 §5 protocol.

export type ErrorReporter = {
  capture(error: unknown, context?: Readonly<Record<string, unknown>>): void;
};
