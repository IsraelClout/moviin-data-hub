# MOVIIN DATA HUB

Responsive storefront and local management prototype for a Ghanaian data bundle business.

## Run

Use Node.js 26 or another Node release with built-in `node:sqlite` support. From this folder, run `node server.mjs` and open http://localhost:8766.

Alternatively run `npm start`. Run the business logic tests with `npm test`.

The local server persists bundles and pending orders in `data/moviin.sqlite`. Opening index.html directly uses the browser-only demonstration instead.

## Included

- Network and bundle selection
- Simulated checkout and local order history
- Local demo profiles and support requests
- Admin desk for sample prices, order status and support
- DataMart network labels and order status vocabulary
- Local SQLite catalog and pending order records when using the Node server
- Bundle search and maximum-price filtering
- Order progress and downloadable text summaries
- Sales analytics and popular bundles based on locally recorded completed orders
- Supplier-cost and profit calculator
- Featured promotions and discount codes for pending orders and checkout previews
- Configurable WhatsApp support link
- Daily, monthly and all-time CSV exports

The Admin desk contains the calculator, promotion settings, WhatsApp contact and report export. With the Node backend running, pending orders, prices, promotions, support requests, supplier cost estimates, WhatsApp contact and order review status are stored in SQLite. Reports use the server workspace records. Customer order history remains on the current browser.

The order review queue supports reference and network search, review-status filtering, notes and recent review history. CSV reports include the review status. Review decisions do not change payment or delivery status.

Restart the Node server after changing server.mjs to load the latest version. The admin workspace is a local development tool and has no account access controls. Order review status is separate from payment or delivery status.

## Integration status

The supplied DataMart GH screenshots describe YELLO (MTN), TELECEL and AT_PREMIUM (AirtelTigo), bundle listings, purchases and order tracking. The local prototype does not contact DataMart or spend wallet funds. Prices remain illustrative. No live payments, Google sign-in or authenticated administration are connected.

A production deployment remains outstanding. The current browser storage is for demonstration only and should not contain real customer information.

The server does not collect money, verify payments or submit supplier orders. The seeded catalog prices are illustrative. Do not deploy this prototype as a live payment service.

## Launch status

This build is a local development application. Production hosting, customer accounts, admin access controls, Paystack payments and DataMart GH fulfillment remain outstanding. Provider testing and operational acceptance are required before taking customer payments.

Pricing is recorded in whole pesewas. New orders retain their original subtotal, discount and promotion code for receipts and reports. Existing orders without a pricing breakdown retain their recorded total.
