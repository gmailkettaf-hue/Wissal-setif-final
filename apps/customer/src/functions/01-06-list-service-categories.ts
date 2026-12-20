import { SERVICE_CATEGORIES } from '../data/setifData';

/** Returns the customer-facing service category catalogue. */
export function listCustomerServiceCategories() {
  return SERVICE_CATEGORIES.map((category) => ({ ...category }));
}
