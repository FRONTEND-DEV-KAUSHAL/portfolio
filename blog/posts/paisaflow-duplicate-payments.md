---
title: One payment, two emails, counted once
description: How PaisaFlow, my expense tracker, spots the same payment in two bank alerts, and the case it still gets wrong.
date: 2026-12-25
for: build
code: https://github.com/FRONTEND-DEV-KAUSHAL/paisaflow
---

PaisaFlow reads bank, UPI and card alerts from Gmail every night and turns them into a list of transactions. The hard part is not reading an email. It is knowing when two emails are about the same payment.

If your bank and your UPI app both write to you about one ₹450 dinner, a simple tracker says you spent ₹900. After a month, every total is wrong and you stop trusting it.

## AI reads, code decides

Each email goes to Gemini, which returns the amount, merchant, date and reference number. The answer has to match a strict Zod schema, or it is rejected. OTPs, offers and declined payments are marked as "not a transaction" and dropped.

The model never decides whether something is a duplicate. That needs the same answer every time, so it is ordinary code with three checks.

## The three checks

**1. Have I seen this email?** Every Gmail message has an ID. If it is already saved, stop. This matters because each sync starts an hour before the last one ended, so no email is missed at the edge. The overlap means some emails are always read twice.

**2. Have I seen this reference number?** Indian payments usually carry a UTR or RRN. If two different emails share one, they describe the same payment.

**3. Have I seen this fingerprint?** Some alerts have no reference number. For those I build a key from the day, the amount, the direction and a cleaned-up merchant name, then hash it:

```ts
const keyPart = tx.reference_number
  ? `ref:${tx.reference_number.trim().toUpperCase()}`
  : `m:${tx.merchant
      .toLowerCase()
      .replace(/[^a-z0-9]/g, '')
      .slice(0, 20)}`;

return crypto
  .createHash('sha256')
  .update(`${day}|${normalizedAmount}|${tx.direction}|${keyPart}`)
  .digest('hex')
  .slice(0, 32);
```

Cleaning the name means "Swiggy Ltd." and "SWIGGY LTD" give the same key. The database also has a unique index on the fingerprint, so a bug in the app cannot save the same one twice.

## Where it is still wrong

There are two cases these checks get wrong.

**Two real payments that look like one.** Buy two ₹20 teas from the same stall on the same day, with no reference number in either alert, and the second is treated as a copy.

**One payment that looks like two.** If the bank's email has a reference number and the app's email does not, their keys are built differently, so they never match.

The second one matters more, because it brings back the exact problem I set out to solve. A better rule would compare amount, day and direction first, and send a near match to the review queue instead of guessing. PaisaFlow already has that queue for low-confidence reads, so the screen for it exists.

## What I would tell someone building this

Let the model do the part that needs reading, and keep the part that needs to be repeatable in code. When the code is wrong, you can point to the exact line and fix it.
