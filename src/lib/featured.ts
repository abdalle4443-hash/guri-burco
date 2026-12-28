/**
 * Placeholder for future featured-listing ("sare u qaad") payments.
 *
 * This version has NO payment system. Do not add mobile-money or card logic here
 * until a payment provider is chosen and contracted. When it is ready:
 *  1. Create a `featured_listings` table (listing_id, starts_at, ends_at, paid_amount, provider_ref).
 *  2. Let only the server (Edge Function with the service role) mark a listing as featured
 *     after the provider confirms the payment. Never trust the browser for this.
 *  3. Flip FEATURED_LISTINGS_ENABLED to true and show the UI control in AgentPage.
 */
export const FEATURED_LISTINGS_ENABLED = false;
