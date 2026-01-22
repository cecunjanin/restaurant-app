# ELAN Lounge Bar - Restaurant App

## Project Summary
A restaurant ordering app for ELAN Lounge Bar with QR code ordering and Stripe payments.

## Live URL
https://restaurant-app-wheat-six.vercel.app

## Features
- QR codes for each table (10 tables created)
- Customer menu with cart functionality
- Stripe Checkout payment integration
- Kitchen dashboard for order management
- Admin panel for menu/table management
- Bilingual support (Montenegrin default, English option)
- Dark theme with amber accents

## Tech Stack
- Next.js 16 with TypeScript
- Tailwind CSS
- Turso (SQLite cloud database)
- Stripe for payments
- Vercel hosting

## Key Files
- `/src/app/page.tsx` - Home page
- `/src/app/table/[id]/page.tsx` - Customer menu
- `/src/app/kitchen/page.tsx` - Kitchen dashboard
- `/src/app/admin/page.tsx` - Admin panel
- `/src/app/api/checkout/route.ts` - Stripe checkout API
- `/src/lib/db.ts` - Database functions
- `/src/lib/translations.ts` - i18n translations
- `/public/logo.jpeg` - ELAN logo

## Environment Variables (Vercel)
- `TURSO_DATABASE_URL` - Turso database URL
- `TURSO_AUTH_TOKEN` - Turso auth token
- `STRIPE_SECRET_KEY` - Stripe secret key (currently placeholder)
- `NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY` - Stripe publishable key (currently placeholder)

## To Enable Real Payments
1. Create Stripe account at https://stripe.com
2. Get API keys from Stripe Dashboard
3. Update in Vercel: https://vercel.com/sead-cecunjanins-projects/restaurant-app/settings/environment-variables

## QR Codes
Located in `/public/qr-codes/` - point to production URL for tables 1-10
