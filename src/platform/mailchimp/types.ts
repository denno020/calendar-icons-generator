// Contract (04 §3.5, ADR-010), frozen at G0. Owned by the Integrator: changes go through the 06 §5 protocol.

export type SubscribeResult =
  | { readonly ok: true }
  | { readonly ok: false; readonly message: string };

/** The legacy JSONP signup (02 §13), repaired. Never rejects: failures and timeouts resolve `{ ok: false }`. */
export type MailchimpSubscribe = (email: string, signal?: AbortSignal) => Promise<SubscribeResult>;
