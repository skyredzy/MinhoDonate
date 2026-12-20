# MinhoDonate

Creator donation website for GawinMinho.

## Routes
- `/` — landing page
- `/gawinminho` — public donation page (UI prototype; checkout UI is not yet connected)
- `/dashboard` — creator dashboard prototype
- `/overlay/gawinminho` — OBS overlay preview

## Payment foundation
- `POST /api/payments/promptpay` creates an amount-locked PromptPay QR using the server-side `PROMPTPAY_TYPE` and `PROMPTPAY_TARGET` environment variables.
- `supabase/migrations/202612200001_create_donation_payments.sql` defines a private payment ledger with a unique provider transaction reference to prevent duplicate confirmations.
- QR creation is not proof of payment. A payment must only become confirmed after a server-side bank/provider inquiry succeeds and its amount and receiving account are checked.

## Required setup before accepting real money
1. Create a dedicated Supabase project for MinhoDonate. Do not reuse an unrelated project.
2. Apply the SQL migration in the Supabase SQL editor.
3. Set the environment variables from `.env.example` in Vercel (server-side only).
4. Configure a real payment verification provider and credentials before enabling slip verification.
5. Add owner authentication and restrict dashboard/payment settings before entering real account details.

The current PromptPay API can generate a QR once the server environment is configured. The public donation page does not yet call this endpoint, and provider-backed verification, payment persistence, TrueMoney Wallet/Gift, and live OBS alerts are not yet enabled. Do not advertise the site as accepting real payments until those parts are implemented and tested.

## Development
```bash
npm install
npm run dev
```
