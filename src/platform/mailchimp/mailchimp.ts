import type { MailchimpSubscribe } from '@/platform/mailchimp/types';

// STUB(WS2): succeeds without sending anything. WS2-14 implements the JSONP call to the legacy audience.
export const subscribe: MailchimpSubscribe = () => Promise.resolve({ ok: true });
