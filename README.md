This is a [Next.js](https://nextjs.org) project bootstrapped with [`create-next-app`](https://nextjs.org/docs/app/api-reference/cli/create-next-app).

## Getting Started

First, run the development server:

```bash
npm run dev
# or
yarn dev
# or
pnpm dev
# or
bun dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

You can start editing the page by modifying `app/page.tsx`. The page auto-updates as you edit the file.

This project uses [`next/font`](https://nextjs.org/docs/app/building-your-application/optimizing/fonts) to automatically optimize and load [Geist](https://vercel.com/font), a new font family for Vercel.

## Customer languages

Customers can switch between English and Amharic using the language button in the public storefront, about, offers, and order pages. Their choice is saved in that browser and applies across those pages. Product names and custom store messages remain as entered.

## Payment setup

Configure the bank account and Telebirr number in **Admin > Settings**. Customers choose either method, send the exact order total, and upload a receipt screenshot or PDF from their phone. Administrators can open the receipt, verify payment, and then approve the order.

Customer checkout requires a name and delivery address; phone is optional and email is not required. Apply schema updates with `npx prisma db push` before deploying schema changes.

Order placement, payment review, approval, cancellation, and delivery updates are saved under **Admin > Daily activity**. Cancelling an unpaid order returns reserved stock without deleting the order; administrators can delete individual activity entries or clear the current day's activity.

## Learn More

To learn more about Next.js, take a look at the following resources:

- [Next.js Documentation](https://nextjs.org/docs) - learn about Next.js features and API.
- [Learn Next.js](https://nextjs.org/learn) - an interactive Next.js tutorial.

You can check out [the Next.js GitHub repository](https://github.com/vercel/next.js) - your feedback and contributions are welcome!

## Deploy on Vercel

### Environment variables

Add these in **Vercel > Project Settings > Environment Variables** for each deployment environment you use, then redeploy:

| Variable | Purpose |
| --- | --- |
| `DATABASE_URL` | Direct PostgreSQL URL for Prisma CLI operations |
| `DATABASE_URL_POOLED` | Pooled PostgreSQL URL for application requests |
| `ADMIN_USERNAME` | Admin login username |
| `ADMIN_PASSWORD_HASH` | Password hash in `scrypt$salt$hex` format |
| `ADMIN_SESSION_SECRET` | Session signing secret, at least 32 characters |
| `BLOB_READ_WRITE_TOKEN` | Required for uploading product images |

Keep actual values in Vercel's environment settings and your local ignored `.env` file; never commit them to GitHub. For Neon, use its direct connection URL for `DATABASE_URL` and its pooled URL for `DATABASE_URL_POOLED`.

This project requires Node.js 22.12 or newer.

The easiest way to deploy your Next.js app is to use the [Vercel Platform](https://vercel.com/new?utm_medium=default-template&filter=next.js&utm_source=create-next-app&utm_campaign=create-next-app-readme) from the creators of Next.js.

Check out our [Next.js deployment documentation](https://nextjs.org/docs/app/building-your-application/deploying) for more details.
