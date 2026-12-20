import type { ServiceQuote } from '../types/wisal';

/** Returns customer quotes in a stable comparison order: accepted first, then lowest price. */
export function compareCustomerRequestQuotes(quotes: ServiceQuote[]): ServiceQuote[] {
  return [...quotes].sort((a, b) => {
    if (a.status === 'accepted' && b.status !== 'accepted') return -1;
    if (b.status === 'accepted' && a.status !== 'accepted') return 1;
    return (a.priceDzd || 0) - (b.priceDzd || 0);
  });
}
