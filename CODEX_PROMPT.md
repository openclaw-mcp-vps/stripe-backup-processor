# Build Task: stripe-backup-processor

Build a complete, production-ready Next.js 15 App Router application.

PROJECT: stripe-backup-processor
HEADLINE: Backup payment processor for Stripe account suspensions
WHAT: Automatically sets up backup payment processors (Square, PayPal, etc.) that activate instantly when Stripe suspends your account. Pre-configures webhooks, handles payment routing, and maintains transaction continuity without manual intervention.
WHY: Stripe suspensions happen without warning and can kill revenue overnight. Most businesses scramble for days to set up alternatives while losing customers. Having a pre-configured backup means zero downtime when suspensions hit.
WHO PAYS: SaaS founders and e-commerce businesses doing $10K+ monthly revenue through Stripe. Especially those in higher-risk verticals like marketplaces, crypto-adjacent services, or international businesses where suspension risk is elevated.
NICHE: fintech-tools
PRICE: $$19/mo

ARCHITECTURE SPEC:
A Next.js SaaS platform that pre-configures backup payment processors (Square, PayPal, Adyen) and monitors Stripe account health via webhooks. When Stripe suspension is detected, it automatically switches payment routing to the active backup processor while maintaining webhook continuity and transaction flow.

PLANNED FILES:
- app/dashboard/page.tsx
- app/api/stripe/webhook/route.ts
- app/api/processors/setup/route.ts
- app/api/processors/switch/route.ts
- app/api/health-check/route.ts
- components/ProcessorSetup.tsx
- components/HealthMonitor.tsx
- components/PaymentRouting.tsx
- lib/processors/stripe.ts
- lib/processors/square.ts
- lib/processors/paypal.ts
- lib/monitoring/health-checker.ts
- lib/routing/payment-router.ts
- lib/webhooks/processor-manager.ts

DEPENDENCIES: next, tailwindcss, stripe, squareup, @paypal/checkout-server-sdk, @lemonsqueezy/lemonsqueezy.js, prisma, @prisma/client, zod, react-hook-form, lucide-react, recharts, cron, node-cron

REQUIREMENTS:
- Next.js 15 with App Router (app/ directory)
- TypeScript
- Tailwind CSS v4
- shadcn/ui components (npx shadcn@latest init, then add needed components)
- Dark theme ONLY — background #0d1117, no light mode
- Stripe Payment Link for payments (hosted checkout — use the URL directly as the Buy button href)
- Landing page that converts: hero, problem, solution, pricing, FAQ
- The actual tool/feature behind a paywall (cookie-based access after purchase)
- Mobile responsive
- SEO meta tags, Open Graph tags
- /api/health endpoint that returns {"status":"ok"}
- NO HEAVY ORMs: Do NOT use Prisma, Drizzle, TypeORM, Sequelize, or Mongoose. If the tool needs persistence, use direct SQL via `pg` (Postgres) or `better-sqlite3` (local), or just filesystem JSON. Reason: these ORMs require schema files and codegen steps that fail on Vercel when misconfigured.
- INTERNAL FILE DISCIPLINE: Every internal import (paths starting with `@/`, `./`, or `../`) MUST refer to a file you actually create in this build. If you write `import { Card } from "@/components/ui/card"`, then `components/ui/card.tsx` MUST exist with a real `export const Card` (or `export default Card`). Before finishing, scan all internal imports and verify every target file exists. Do NOT use shadcn/ui patterns unless you create every component from scratch — easier path: write all UI inline in the page that uses it.
- DEPENDENCY DISCIPLINE: Every package imported in any .ts, .tsx, .js, or .jsx file MUST be
  listed in package.json dependencies (or devDependencies for build-only). Before finishing,
  scan all source files for `import` statements and verify every external package (anything
  not starting with `.` or `@/`) appears in package.json. Common shadcn/ui peers that MUST
  be added if used:
  - lucide-react, clsx, tailwind-merge, class-variance-authority
  - react-hook-form, zod, @hookform/resolvers
  - @radix-ui/* (for any shadcn component)
- After running `npm run build`, if you see "Module not found: Can't resolve 'X'", add 'X'
  to package.json dependencies and re-run npm install + npm run build until it passes.

ENVIRONMENT VARIABLES (create .env.example):
- NEXT_PUBLIC_STRIPE_PAYMENT_LINK  (full URL, e.g. https://buy.stripe.com/test_XXX)
- NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY  (pk_test_... or pk_live_...)
- STRIPE_WEBHOOK_SECRET  (set when webhook is wired)

BUY BUTTON RULE: the Buy button's href MUST be `process.env.NEXT_PUBLIC_STRIPE_PAYMENT_LINK`
used as-is — do NOT construct URLs from a product ID, do NOT prepend any base URL,
do NOT wrap it in an embed iframe. The link opens Stripe's hosted checkout directly.

After creating all files:
1. Run: npm install
2. Run: npm run build
3. Fix any build errors
4. Verify the build succeeds with exit code 0

Do NOT use placeholder text. Write real, helpful content for the landing page
and the tool itself. The tool should actually work and provide value.
