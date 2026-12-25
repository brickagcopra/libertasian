# Completed Tasks

## 2026-12-24 — BIR Registration Seal Badge on the website
- [x] The badge from the certificate is in the footer of every public page, unaltered, and links to the BIR verification page. The QR code decodes from the published image. The full certificate is not published.

## 2026-12-25 — Pass Sales and accounting fix deployed
- [x] PR #602 (API with migration, then web) and PR #603 (API) merged and deployed; accounting fix live 2026-12-25 01:34Z.
- [x] Deploy workflows pin `prisma@6.19.2` for `migrate deploy` (unpinned npx fetched v8, which cannot run these migrations).

## 2026-12-24 — Accounting actions failed for every admin
- [x] Posting and voiding journal entries and closing periods always failed: `@CurrentUser('id')` ignores its argument, so the service got the whole user instead of the id. The controller now uses `user.sub`.
- [x] Request-level tests added (the old ones called the handlers directly and missed it). Checked on a throwaway Postgres: the old input is rejected by Prisma, the new one posts, voids, closes and writes the audit rows.

## 2026-12-24 — Admin list of website pass sales
- [x] Admin > Pass Sales (`/admin/pass-sales`, needs admin:billing): sales that still need an invoice (oldest first), invoiced, unfinished and all, with buyer, amount, Manila time and PayPal ids. Flags buyers who paid but have no active pass.
- [x] Records the number and date of the paper invoice on the payment (`bir_invoice_number`, `bir_invoice_date`), with edit and remove, all audited. A number can be shared only by same-day sales under PHP 500.
- [x] PR #601 (no app purchase during a pass) merged; API deployed 2026-12-24 13:13Z.

## 2026-12-24 — No app purchase while a website pass is active
- [x] API: `POST /store/purchase-intent` answers 409 `web_pass_active` with the popup text (plan, Manila end date, why). A store purchase that still arrives during a pass is honoured and audited as `billing.iap.double_subscription_detected`.
- [x] App: asks the server before opening the store sheet; popup explains the reason, also once when a pass holder opens the plans screen. If the server cannot answer, nothing is charged and the user is asked to try again.
- [x] PR #600 (billing page wording for passes) merged and deployed 2026-12-24 09:20Z.

## 2026-12-24 — Billing page wording for website passes
- [x] Billing page: Active badge, "30-day/365-day website pass, paid once", "Active until <date>. It does not renew", no auto-renew payment method text, and a note to wait until the pass ends before buying again. Free accounts are pointed to /pricing while passes are on sale.
- [x] Members plan card: "Website pass" and "Ends" instead of "Billed monthly" and "Renews" ("Ends" also for cancelled subscriptions). Web vitest 152/152 on billing, checkout, pricing.
- [x] PR #599 (invoice wording, web cache directory) merged and deployed 2026-12-24 08:55Z.

## 2026-12-24 — Invoice wording and web cache directory
- [x] PRs #597 (retryable pass grants) and #598 (no invoice promise on /checkout, return page, /pricing) merged and deployed 2026-12-24.
- [x] /terms no longer says we issue an invoice for website passes; /refund-policy and /contact ask for the payment date and amount instead of an invoice number (Team/Enterprise still quote theirs).
- [x] `Dockerfile.web`: `.next/cache` exists and belongs to the runtime user, so Next's fetch cache no longer fails with EACCES.

## 2026-12-23 — Website pass grant retry (PayPal Phase 3 preparation)
- [x] A grant that fails after the capture now answers PayPal with a 5xx so the webhook is delivered again, and a retry resumes the existing subscription row (it is unique per order) instead of failing on it. API web-passes 20/20 (jest).
- [x] Webhook URL in the notes corrected to include /api/v1; PayPal variables added to .env.example.

## 2026-12-23 — Website pass checkout, web half (PayPal Phase 2, PR #595, deployed 2026-12-24 01:07Z)
- /checkout Pay button driven by the API availability flag (public endpoint), sign-in round trip, PayPal redirect (host-checked), cancel notice.
- /checkout/paypal/return confirms the capture: granted / pending / declined / retry / invalid states.
- Tests: checkout 11, return page 5 (vitest); API web-passes 15 (jest).

## 2026-12-23 — Website names PayPal instead of HitPay (PR #592, deployed)
- [x] HitPay declined onboarding (no reason given). PayPal PH Business account opened for Libertasian Inc with the CEO as representative (merchant ID ECRL6E2CAVLXU); unverified, no bank linked yet.
- [x] `webPasses.processor` = PayPal, methods "Visa and Mastercard cards" or "a PayPal account"; footer/refund-policy wording; terms and refund policy dated December 23, 2026. Pay button still disabled (`checkoutOpen=false`).
- [x] Web vitest 151/151 on affected suites; type-check unchanged (261 pre-existing); CI green. Smoke: /, /checkout, /pricing, /refund-policy, /terms 200 with PayPal and 0 HitPay mentions.

## 2026-12-13 — /pricing shows the store prices; coupon box removed (PR #587)
- [x] Edu/Pro cards list App Store and Google Play prices from `businessInfo.billing.storePrices`: App Store Pro ₱1,990/₱19,990, Edu ₱499/₱4,990; Google Play Pro ₱2,000/₱20,000, Edu ₱500/₱5,000 (Play rounds to ₱50 after 12% VAT). Previously showed plans-table ₱999/₱299.
- [x] Coupon box, promotions banner and card promo badges removed (no web checkout to redeem). Annual toggle label "(about 2 months free)".
- [x] PR #588: Edu/Pro cards no longer show the plans-table "7-day/14-day free trial" — the stores have no trials or intro offers. Team keeps its trial line.

## 2026-12-13 — Store-only billing copy (PR #585, merged b17b2a09, deployed 17:07Z)
- [x] Paddle declined the account (legal/professional-advice category). Did NOT hide features to pass review; switched to App Store + Google Play only.
- [x] `businessInfo.billing` replaces paymentMethods/merchantOfRecord/appStoreBilling. /pricing (how to subscribe, store cancellation, taxes collected by Apple/Google, Team/Enterprise CTA = "Contact Sales" mailto), /terms §5, /refund-policy (Apple decides App Store refunds; we refund Play + invoiced under the 7-day rules), footer, billing settings message. All Paddle wording removed.
- [x] Web vitest 163/163; CI 21/21. Smoke: 7 public pages 200, 0 "paddle" mentions, store copy present, Team/Enterprise mailto on /pricing, bad login 401; billing terms checked visually.

## 2026-12-13 — Payment processor alternatives + Paddle site prep (PR #579, merged 4021dcb5, deployed 2026-12-13 14:19Z)
- [x] Researched alternatives to PayMongo/Maya/Xendit (unresponsive). Ruled out: Dragonpay (absorbed by Xendit 2026-07), Lemon Squeezy (shutting down 2027-03-31), Airwallex (GCash only for HK/AU/SG/UK/EU entities), Stripe (no PH entities). Chosen: Paddle (MoR; cards/PayPal/Apple Pay/Google Pay; NO GCash/Maya). PayPal Business = fallback (no GCash either). HitPay = later option for GCash prepaid passes.
- [x] Google Play PH accepts GCash, PayMaya, ShopeePay, cards, PayPal, carrier billing (support.google.com/googleplay/answer/2651410, PH version). Prod `STORE_PURCHASE_AVAILABLE_ANDROID=true` and `_IOS=true` (in .env and running api). store_purchases has 0 rows; store_webhook_events = sandbox only (play 18, latest 11-22; app_store 16, latest 09-15).
- [x] Paddle vendor account exists (display name "Libertasian LLC" by mistake; legal entity is LIBERTASIAN INC.). 0/3 onboarding tasks done.
- [x] PR #579: `businessInfo.merchantOfRecord` (Paddle.com) + `appStoreBilling`; /terms, /refund-policy, /pricing, footer name Paddle.com as online reseller / Merchant of Record; web payment methods now Visa, Mastercard, Amex, PayPal, Apple Pay, Google Pay (GCash/Maya/QR Ph removed for web; GCash/PayMaya noted via Google Play). Web-only deploy; smoke: 6 public pages 200 with MoR text, bad login 401. CI 21/21.
- [x] PR #581 (merged 18d275e8, deployed 14:44Z): footer links the Google Play listing (Product column "Android App" + link under the App Store QR). Smoke: /, /pricing, /terms 200 with the Play link; bad login 401. CI 21/21.
- [x] PR #583 (merged 545ed81f, deployed 15:10Z): footer shows a Google Play QR beside the App Store QR (captioned), replacing the text link. QR generated with `qrcode`, decoded back to the listing URL with jsQR. Checked visually on live /pricing. CI 21/21.

## 2026-12-13 — Word/PDF download of generated drafts (PR #577, merged a71ba07a, deployed 2026-12-13 04:00Z)
- [x] `POST /exports {contentType:'pleading'}` → DOCX (primary, editable) or PDF. Access: owner within org only (same rule as PleadingsService.findById); refuses drafts not yet completed.
- [x] Layout model `apps/api/src/modules/exports/draft-document.ts` (pure, unit-tested) + renderers `draft-renderers.ts`. Format = Efficient Use of Paper Rule A.M. No. 11-9-4-SC (verified: 8.5"x13" paper — NOT A4 — 14-pt, margins 1.5 L / 1.2 T / 1.0 R / 1.0 B, pages numbered). DOCX font Bookman Old Style; PDF Times.
- [x] Per category: court filings get a PH caption from the inputs (Republic of the Philippines / court / parties - versus - / docket / x---x) and a right-half counsel block (Roll/PTR/IBP/MCLE) if the draft has none; affidavits get a venue header + jurat; contracts get IN WITNESS WHEREOF, party/witness lines and an acknowledgment if missing; letters untitled. Generated caption/party sections are dropped; inline [SOURCE uuid§uuid] markers stripped. Last page = "DRAFTING NOTES — REMOVE BEFORE FILING OR SIGNING" (controlling law, checklist, sources).
- [x] Web + mobile draft detail pages: Export (PDF / Word) button when completed; web breadcrumb renamed Drafting Skills.
- [x] Tests: API exports 105/105 (layout, renderer page geometry, access), mobile pleadings/exports 27+3, web exports/pleadings 48; api+mobile tsc clean.
- [x] Deployed api+web (no migration; `migrate status` up to date), nginx reloaded. Smoke: home 200, bad login 401, POST /exports unauth 401; rendered a sample DOCX (PK) + PDF (%PDF) with the compiled dist inside the prod api container. CI 21/21.

## 2026-12-12 — Drafting skills across 15 PH practice areas (PR #574, merged e7c2ef65, deployed 2026-12-13 02:22Z)
- [x] Reviewed legalskills-ai.pages.dev (US prompt library: 22 areas, a 5-step framing/authority/inputs/draft/verify method). Only the concept was reused; skills are behind a paywall and none of their content was copied.
- [x] Built on the existing pleadings pipeline (template → BullMQ → rag `/pleadings/generate`). Migration `20261212120000_add_pleading_template_practice_area` (`practice_area` VARCHAR(50) DEFAULT 'litigation' + index). Catalog = `apps/api/src/modules/pleadings/practice-areas.ts` (15 areas in 3 groups, 14 categories incl. contract/affidavit/letter/opinion/corporate_document/regulatory_filing/policy).
- [x] 192 templates (7 original + 185 new) in `apps/api/prisma/seeds/practice-skills/*.ts`, each with `authorities` (controlling PH law) + `verifyChecklist`. Uncertain issuance numbers were deliberately put in checklists as "confirm current …" rather than cited. `seed:pleading-templates` validates the catalog first, then upserts.
- [x] API: `GET /pleadings/practice-areas` (counts), `GET /pleadings/templates?practiceArea&category&q` (validated DTO), `practiceArea` filter on `GET /pleadings`.
- [x] RAG (prompt `pleading_draft_v2`): instructions for the 7 new categories, a CONTROLLING LAW block, authorities added to the retrieval query; citations whose source is not in the retrieved set are now dropped (fabricated section IDs cleared).
- [x] Web: "Drafting Skills" page with Skill Library grid → dialog pre-filtered by area, search, area/type filters, controlling-law + checklist panel (form and detail). Fixed "View source" links never rendering (citations are stored snake_case `source_id`).
- [x] Mobile: Skill Library screen (`/workspace/pleadings/library`), create screen area param + search + scrollable area/type chips + guidance panel, detail shows checklist; context under 5 chars no longer 400s.
- [x] Tests: API pleadings 34/34 (incl. catalog validity + ≥8 skills per area), rag pleading+prompts 57/57, web pleadings/workspace 84/84, mobile pleadings 16/16; tsc clean for api/mobile, no new web tsc errors.
- [x] Deployed: api/web/rag-service rebuilt; migration 20261212120000 applied (was the only pending one); seed run from an esbuild bundle of `prisma/seed-pleading-templates.ts` (prod image has no ts-node) in a one-off api container → 192 created, 0 updated. Prod had NO pleading templates before (the original 7 were never seeded there). nginx reloaded; smoke: home 200, bad login 401, /api/v1/pleadings/practice-areas 401 unauth, 15 areas populated in pleading_templates, no errors in api/rag logs. CI 21/21 (first run caught 5 stale mobile screen-test mocks, fixed in 65770b11).

## 2026-12-11 — Library filters/sections, real streak, web subject chips (PR #571)
- [x] Mobile Library: chips All/Jurisprudence/SC Issuances/Statutes/Rules/Bar Q&A send concrete document types (old chips sent classes with zero rows); court chips send stored display text (old `SUPREME_COURT` keys matched nothing); title search sends `search` (old `query` key was rejected by the API); published only; bar subjects with documents only; paid groups hidden for preview-only accounts; "Pack of the week" sample banner removed. Hub tiles for Jurisprudence + SC Issuances.
- [x] API `GET /documents`: comma-list `documentType`, `barSubjectCode`; `/study/stats` reports a lapsed streak as 0.
- [x] Home streak strip uses real `/study/stats` (hidden until loaded). Web `/search` gets the 8 subject chips (`barSubject`).
- [x] Merged e2268c9f, api+web deployed 2026-12-12 00:40Z (healthy, nginx reloaded, home 200, bad login 401). CI 21/21; mobile full suite 2254/2254 (a copy-scanner test rejected the word `paid` in code → flag renamed `entitledOnly`).
- [x] Tests: API documents+study 154 pass, mobile affected suites 80 pass, web search 117 pass; tsc clean (api, mobile).

## 2026-12-11 — LLM cost review, tester feedback (PR #566), ingestion diagnosis (PR #567)
- [x] Cheaper Inference evaluated and rejected (unidentified "free" models, default content retention, no SLA; saving ≈ $10–25/mo). OpenAI Flex/Batch job map recorded in pending-tasks.
- [x] PR #566 opened: home "What is your legal concern?" CTA → Ask mode (AI answer), subject chips + starters, `POST /search` `barSubject` filter (keyword-only), larger home text. API search specs 100/100, mobile 2241/2241, tsc clean.
- [x] Prod diagnosis: the 11-04 "stall" was upstream quiet (26 SC decisions auto-published 12-11). 8,938 drafts are blocked only by missing court; Lawphil courts mislabeled by text extraction. PR #567 opened (court from /judjuris/ URL, 66 tests pass). Data repair awaits user approval.
- [x] PR #567 merged + deployed; 29,665 Lawphil rows repaired to Supreme Court (audited); OpenSearch court fields updated; draft publish backfill finished 15:49Z (44,006 published, 1 draft left for review, index complete).
- [x] PR #566 checked on emulator (release build), then: Ask box 2x tall + wraps (Return still submits), subject pill stays visible while typing, pill text / "Try asking" label switched from lime to ink colors. Merged with main, squash-merged (fc3bec19), API deployed 22:38Z (api only, no migrations), nginx reloaded; smoke: home 200, bad login 401, unauth search 401. Mobile 2243/2243, API search 705/705.
- [x] SC issuances crawler built, PR #568 merged (99bbf877) and deployed 2026-12-11 19:05Z: migration 20261211120000 applied, api/web/worker-service/worker-beat rebuilt (all healthy), nginx reloaded. Verified on prod: endpoint row active (0 6 * * *), schedule entry present, in-container discover returned 202 candidates over the bundled TLS chain.

## 2026-12-05 — Cancel-at-period-end fix (PR #565, merged f8584a61, deployed) + web paywall ON
- [x] cancelSubscription records REQUEST_CANCEL/CANCEL_IMMEDIATELY before gateway deactivate; handlePlanDeactivated leaves CANCELLING rows with a future currentPeriodEnd alone (cancellation_end event ends them). Billing note links App Store + Play.
- [x] Prod `.env`: PAYWALL_ENFORCED_WEB=true (backup `.env.bak-20261205-webpaywall`). Free web accounts now see only the statutory corpus; decisions (43,833) and bar exam material are gated, upsell → /pricing → billing note → mobile apps. Admins bypass, so verify as a free account.

## 2026-12-04 — Store status + web checkout off (PR #564, merged 51abdb79, deployed)
- [x] Verified live: 1.0.5 is in production on BOTH stores (Play production "Available on Google Play", released Nov 22, PH+US; iOS 1.0.5 Review Completed / Ready for Distribution). Play listing: play.google.com/store/apps/details?id=com.libertasian.app (developer shown as "Brick Agcopra" — personal account).
- [x] New users since 2026-11-25: 4, all Google sign-in, all email-verified, all on Free, all on web (Chrome).
- [x] Found prod XENDIT_SECRET_KEY is a TEST key (`xnd_development_`); a web user "bought" Edu via the sandbox on 2026-12-01 (no money moved). `WEB_CHECKOUT_ENABLED` (default false) now 503s POST /billing/checkout, /checkout/preview, /authorize; web billing page hides Upgrade/Change Plan, ignores ?plan=, points to the mobile apps. Verified on prod in the browser.

## 2026-11-23 — Test accounts out of admin counts (PR #562) + mobile 1.0.6 (PR #563)
- [x] `common/utils/test-accounts.ts` (domains: cloudtestlabaccounts.com = Google Play pre-launch / Firebase Test Lab robots). Admin Users list hides them by default ("Show test accounts" checkbox / ?includeTestAccounts=true); customer summary (orgs by billing owner, sign-ups, seats), DAU/WAU/MAU and retention cohorts exclude them. Already-stored daily aggregates are not recomputed.
- [x] app.json 1.0.6 (1.0.5 is in review); EAS build iOS 1.0.6 b42 + Android 1.0.6 vC25 started with auto-submit to TestFlight / Play internal.
- [x] Prod deploy of #561 caused ~1 min of 502s (nginx cached old container IPs); fixed with `nginx -s reload`, now part of the deploy recipe.

## 2026-11-23 — Require a verified email before password sign-in (PR #561, merged 1b89a634)
- [x] Diagnosis (prod): 28 of 37 password sign-ups unverified (no paying users, only 1 live session); code emails WERE delivered (Brevo SMTP logs). Cause: mobile had no code screen (register -> "check your email, then sign in" -> login) and login ignored email_verified. Google/Apple sign-ups are provider-verified.
- [x] API behind EMAIL_VERIFICATION_REQUIRED (Joi default false): unverified password login -> 400 `{code:'EMAIL_NOT_VERIFIED'}` + fresh code (60s cooldown, not counted as a credential failure); refresh revokes the family of an unverified user. 400 chosen because pre-#561 mobile builds mask 403 and show "Invalid email or password" for 401.
- [x] Email: "Verify my email" link `APP_URL/verify-email#email=..&code=..` (fragment: never reaches server logs). Code TTL still 15 min.
- [x] Web: login routes EMAIL_NOT_VERIFIED to /verify-email (keeps ?from=); verify page reads the fragment, auto-submits, strips it.
- [x] Mobile: `(auth)/verify-email.tsx` (oneTimeCode autofill, auto-submit, resend 60s); register and refused login route there. Ships with the next store build (after 1.0.5).
- [x] Admin: Users list "Email verified/unverified" filter; detail sheet Resend code / Mark verified (POST admin/users/:id/resend-verification | mark-email-verified, admin:users + MFA, audited `admin.user.*`).
- [x] Tests: API 5661 pass (6 new gate tests), web 2221 pass, mobile auth screens 53 pass; CI 21/21.

## 2026-11-22 — Device limits phase 2c: account-sharing signal (branch feature/device-limits-phase-2-sharing-signal)
- [x] Measured prod first (read-only, last 30d): 146 token_refresh + 41 sign-ins, 100% carry geo but unknown cities are '' not NULL; 18 user-days, all at 1 place; 0 impossible-travel jumps. Thresholds therefore uncalibrated -> advisory only.
- [x] API `modules/users/account-sharing/`: pure `assessSharing` (places = city -> region -> country, blanks ignored; impossible travel = consecutive events >500 km apart at >900 km/h; no IP counting), `AccountSharingService.report(hours)` over login_events (success types + token_refresh, 100k row cap), `GET /admin/users/sharing-signals?hours=1..168` (admin:users, MFA), daily cron 00:00 UTC (08:00 Manila): audit `security.account_sharing_suspected` per account + `sendSecurityAlert` email to admin:users staff (user id prefix only, no emails in the email). Env: SHARING_ALERT_ENABLED (default true), SHARING_WINDOW_HOURS=24, SHARING_MIN_PLACES=4, SHARING_MIN_JUMP_KM=500, SHARING_MAX_SPEED_KMH=900.
- [x] Web: /admin/account-sharing page (24h / 72h / 7 days), sidebar link "Account Sharing".
- [x] Tests: detector 9, service 6, controller +2; API users+notifications+auth 326 pass, tsc clean. Web 68 pass incl. 3 new, eslint clean.

## 2026-11-22 — Device limits phase 2b: "Your devices" screen (branch feature/device-limits-phase-2-devices-screen @ 48dfe16a)
- [x] API: `GET /auth/sessions` adds `inUse` (null = unknown when the cap is off), `GET /auth/sessions/limits` -> { maxSignedIn, maxInUse } (null = no cap), `POST /auth/sessions/revoke-others` (keeps caller, frees in-use slots, audit `auth.other_sessions_revoked`; 400 for tokens without sid). Auth specs 176 pass, tsc clean.
- [x] Web: `features/settings/components/devices-section.tsx` replaces the old "Active Sessions" card (device name, This device / In use now badges, last active, sign out one, sign out all other devices, limits line). 46 settings tests pass, eslint clean, no new tsc errors.
- [x] Mobile: `app/settings/devices.tsx` + `features/devices/hooks/use-devices.ts`, row in Settings under Security; confirm alerts; copy avoids "plan" (no-purchase-copy test). 55 settings tests pass, tsc clean (local `.expo/types/router.d.ts` patched for the new route; it regenerates on `expo start`).

## 2026-11-22 — Device limits phase 2a: concurrent-use cap (branch feature/device-limits-phase-2-concurrency, NOT committed/pushed)
- [x] API `SessionConcurrencyService` (modules/auth/session-concurrency, @Global module): per-user Redis zset `nest:session:active:{userId}` (sid -> last request ms) + `nest:session:displaced:{userId}` set, one atomic Lua script per request. Newest K by last request keep the slot; the one pushed out is marked displaced (sticky, no silent ping-pong); sessions idle > window just drop out unmarked. Pro 2 / Edu 1 / others uncapped; platform admins and tokens without `sid` exempt. Plan code cached `nest:session:tier:{orgId}` 300s. Fails open. Env: DEVICE_CONCURRENCY_ENABLED (default false), DEVICE_CONCURRENCY_PRO=2, DEVICE_CONCURRENCY_EDU=1, DEVICE_CONCURRENCY_WINDOW_SEC=600.
- [x] `JwtAuthGuard.canActivate` runs the check after passport auth (optional deps, so bare `new JwtAuthGuard()` still works) -> 409 `{ code: 'session_displaced' }`. `@AllowDisplacedSession()` on logout, GET/DELETE sessions, new `POST /auth/sessions/claim` (audit `auth.session_claimed`). Logout / revoke one / revoke all release the Redis slots.
- [x] Web: `lib/session-displaced.ts` store, api-client (fetch + upload) and AI-answer / deep-research streams raise it; `SessionDisplacedDialog` (root layout): "Use it here" -> claim + invalidate queries, "Sign out"; queries no longer retry 409.
- [x] Mobile: `features/session-displaced` (external store + `SessionDisplacedHost` modal in root layout), api-client + AI-answer stream raise it, queries no longer retry 409.
- [x] Tests: API session-concurrency (8 mocked + 6 real-Lua against a throwaway redis:7, opt-in via SESSION_CONCURRENCY_REDIS_URL), guard 6, controller +2; auth+common 525 pass, tsc clean. Web 385 pass (incl. 6 new), no new tsc errors (376 pre-existing), eslint clean. Mobile full suite 2221 pass after fixing 2 regressions (copy said "plan", which the App Review no-purchase-copy test forbids outside the purchase surface — now "Your account can be used on a limited number of devices"; _layout.test mocks the host), tsc clean.

## 2026-11-21 — Android purchases: RevenueCat, build, prod flag, analytics 400s
- [x] RevenueCat: imported the 4 Play subs (`<id>:<basePlan>`), attached pro.* to entitlement `pro` and edu.* to `edu`, mapped all 4 into the default (current) offering packages. Verified: the public API with the goog_ key returns all 4 packages with plan ids.
- [x] eas.json production env: `EXPO_PUBLIC_REVENUECAT_ANDROID_KEY` added (branch `chore/android-revenuecat-key` @ 6e0d2fd4, pushed: NO, PR: NO).
- [x] Android 1.0.3 vC19 built (EAS 4534bd63) and live on the Play INTERNAL track (submission 31a9b8d8). AAB verified: key in bundle, billing client + BILLING permission present.
- [x] Prod `.env`: `STORE_PURCHASE_AVAILABLE_ANDROID=true` (was unset, so false and Android had no Plans entry). Backup `.env.bak-20261121-android-store`.
- [x] Android purchase VERIFIED on device (vC19, user bought a plan). Earlier `sdk_failed` was the phone still on alpha vC18 (no key).
- [x] Post-purchase screen: confirmed purchase/restore now shows "You're all set" + Done instead of plans + Continue (PR #550, 94e1ecaf). Android key PR #551 (628a0d7c) merged.
- [x] Android 1.0.3 vC20 (EAS 984eefee, from main @ 94e1ecaf) live on the INTERNAL track (Nov 21 9:35 PM).
- [x] iOS 1.0.3 approved and auto-released: live on the App Store (PH + US) since 2026-11-21 22:52 UTC.
- [x] In-app "Manage or cancel subscription" (PR #552, a4998217): subscribers see "Your subscription is active" instead of plans/Continue (also prevents a 2nd Play subscription); iOS uses Apple's sheet, Android opens the Play page via lib/store-account-page.ts (https store hosts only). Android vC21 (EAS c1d4eaf6) ACTIVE on internal track.
- [x] Repeated Google Play receipts explained: license-tester renewals (annual = every 30 min, max 6), all "Test:" orders, no money moved.
- [x] Analytics 400s: the 4 purchase telemetry events were missing from the API taxonomy; the mobile client also replayed refused events in /events/batch forever. PR #549 merged (69e9b815), API DEPLOYED and healthy. Mobile half (drop permanently refused events) ships with the next build.

## 2026-11-21 — Moderation: old reports worked + appeals, report cap, bulk actions
- [x] Prod queue cleared: the 4 Aug-15/16 `misinformation` reports (2 posts, both accurate RA 9165 / People v. Doria commentary, filed by QA accounts, 3 since deleted) DISMISSED via ModerationService in the api container as the platform moderator; `moderation_actions` + `audit_logs` rows written. 0 open reports/flags.
- [x] Author appeals: `moderation_appeals` (one per decision, 30-day window, only while in effect). User API `GET /community/standing/decisions`, `POST /community/standing/decisions/:id/appeal`; admin `GET /admin/moderation/appeals`, `POST /admin/moderation/appeals/:id/decide` (grant restores content / lifts sanction). Stats + daily email include open appeals. Notices say how to appeal and deep-link (`entityType: community_standing`).
- [x] Daily report cap: 20 reports per user per rolling 24h across posts, comments and community flags → 429 `quota_exceeded` + retryAfterSeconds. New (reporter_user_id, created_at) indexes.
- [x] Bulk actions: `POST /admin/moderation/cases/bulk-resolve` (≤50, per-case results); web queue checkboxes + bulk toolbar + dialog; Appeals tab with open count.
- [x] Mobile: Settings › Community standing (decisions, appeal form, outcomes).
- [x] Tests: API 5560/5560; web moderation+admin 160/160; mobile settings/notifications pass. Migration verified on a throwaway DB.
- [x] Merged PR #546 (f4ff5588) and DEPLOYED: prod migration `20261122120000_add_moderation_appeals_and_report_indexes` applied, api+web rebuilt and healthy, new routes live (401 without auth).
- [x] iOS 1.0.3 build 36 started on EAS (9c2c1d0e) from f4ff5588, 2026-11-21.
- [x] Build 36 submitted to TestFlight (EAS submission 225935c2-5e44-42eb-a53c-9e7c3dd19fb8, FINISHED).
- [x] Expo SDK 58 upgrade coded + tested (PR #547): RN 0.88, React 19.3, expo-av -> expo-audio, MMKV 4, google-signin 17, splash plugin, Xcode 27.2 image.
- [x] PR #547 squash-merged (d29999fb). iOS 1.0.3 (38) uploaded to TestFlight and SUBMITTED FOR REVIEW in ASC (draft swapped from build 34 to 38), 2026-11-21.
- [x] Android 1.0.3 vC18 (SDK 58) submitted to Play alpha track (EAS submission 202c9c8d-2316-46ac-97fb-15d567e0d3f9, FINISHED).
- [x] Google Play production access GRANTED for com.libertasian.app (2026-11-21).
- [x] eas.json Android submit track alpha -> production.
- [x] Play base-plan product id support (mobile + API + RevenueCat pull): PR #548 merged (3c5be6f0), API DEPLOYED to prod 2026-11-21 (healthy, verified in container). Mobile half ships with the next build.

## 2026-11-20 — Moderation queue (branch feature/moderation-queue)
- [x] Researched Discourse / Reddit / Mastodon / Discord / YouTube moderation + Apple 1.2: cases grouped per target, oldest-first with 24h SLA, content + author actions, auto-hide, append-only log.
- [x] API `modules/moderation`: cases/stats/detail, resolve (dismiss|remove, resolves all open reports in one tx), restore, sanctions (warning/suspension/ban, ban can remove all content), revoke, log. Tables `moderation_actions`, `community_sanctions`. Moderators can't act on their own content.
- [x] Enforcement: suspended/banned users can't post, comment, review or publish study items; a moderator-removed study item can't be re-published by its author.
- [x] SECURITY: `community:moderate` was on the system owner role (73 prod owners) → any signup could list all reports and remove any post. Now platform-scoped; feed/community admin controllers use PlatformPermissionsGuard.
- [x] Web: `/admin/moderation` queue + case detail, sidebar entry, dashboard tile. API 5549/5549, web moderation/admin 270/270.

## 2026-11-20 — App Review compliance shipped (PR #544, 8a8d042b)
- [x] Terms (mobile + web §7.1): zero-tolerance clause. App: one-time Community Guidelines agreement before the first post/comment (`features/community-guidelines`).
- [x] API `common/utils/content-filter.ts`: blocks slurs, profanity and sexual vulgarity (EN+FIL) on post/comment create+update and community reviews; legal vocabulary allowed (spec).
- [x] Comment reports: `feed_comment_reports` + `POST /feed/comments/:id/report` + admin list/resolve; app comment options sheet (report + block); community items reportable via FlagModal.
- [x] Deployed: prod migration applied, api+web rebuilt, /privacy and /terms show the new sections, health 200.
- [x] iOS 1.0.3 build 35 started on EAS.

## 2026-11-20 — AI-data disclosure fixes (branch feat/mobile-ai-data-consent)
- [x] Traced every OpenAI path: only rag-service `core/generation.py` calls OpenAI; embeddings (sentence-transformers), TTS (Kokoro), OCR and Help chat (local KB) don't. The mobile gate covers every NestJS route that reaches it; research-workspaces is not used on mobile. No name/email in any RAG request body.
- [x] Web privacy policy: new 2.4 Third-Party AI Processing (OpenAI) + OpenAI in 7. Data Sharing; Last updated -> 2026-11-20.
- [x] Consent sheet lists case comparisons (gated but unlisted). Settings gains Privacy Policy + Terms of Use rows.

## 2026-11-20 — Store status check + Play re-application
- [x] Play: the dashboard showed all 3 closed-test criteria met; re-applied for production with refreshed answers (removed the unverified "90,000+ decisions" claim; added the new page-4 "what did you do differently" answer). Console now reads "We have your application for production access".
- [x] Apple: LIBERTASIAN iOS 1.0.2 "Ready for Distribution". The App Compliance "New" badge = China-mainland items only (see pending).
- [x] Apple: removed China mainland from App Availability (now 95 regions; status "Processing to Not Available").

## TLS cert expiry alert (2026-11-16, PR #539)
- [x] Root cause: certbot renewed fine on 2026-11-04 (standalone + pre/post hooks stop/start nginx), but nginx serves COPIES in infrastructure/nginx/ssl/ and nothing copied the new cert (same cause as the 2026-10-04..06 outage).
- [x] Prod: copied cert4 into the ssl dir and reloaded nginx. All three hostnames now serve notAfter 2027-02-02; health 200.
- [x] PR #539: `infrastructure/scripts/certbot-deploy-hook.sh` (copy + nginx reload), guide §3.3–3.4 corrected; installed into /etc/letsencrypt/renewal-hooks/deploy/ on prod.

## 2026-09-30 — Deep Research device-test builds
- [x] Android 1.0.2 / vC15 (build 044d787d) → Play internal track; console reads "Available to internal testers" (Libertasian Testers, 27). Alpha/production untouched.
- [x] iOS 1.0.2 / 33 rejected by ASC (1.0.2 train closed after App Store approval, 90062/90186) → bumped to 1.0.3 (#534) → iOS 1.0.3 / 34 (build d675b3f8) uploaded to TestFlight (submission 51890f68 FINISHED). Not submitted for review.
- [x] ASC TestFlight verified: upload 1.0.3 (34) Complete; build 34 "Ready to Submit" in internal group Team (Expo).

## 2026-09-29 — Section chunks for search (2 PRs opened, not merged)
- [x] PR1 #528 fix(rag): hybrid fusion keeps only the best-ranked hit per (document_id, section_id) before top_k; document rows keyed by their own id
- [x] PR2 feat(api): `chunkSection` (>1,800 chars → ~1,500-char chunks, ~150 overlap, sentence-snapped ±200); chunk rows `{sectionId}:c{n}` in keyword (live + rebuild) and vector (full chunk as snippet); stale-row sweeps; backfill `pruneStale`; `EMBEDDING_BACKFILL_URL` + `embedding-backfill` compose service; opensearch 6G / 2g heap

## 2026-09-28 — Deep Research quote matching (PR opened, not merged)
- [x] `filter_citations` matches quotes via `match_quote`: casefold, collapsed whitespace, no space before `, . ; : )`, unified curly quotes/dashes, trailing punctuation stripped; "..."/"…" and "`: (a)`" list-item joins split into fragments (3+ words each, in order, same passage). Delivers the PASSAGE span joined by " … ", never the writer's text. Paraphrases stay `quote_not_found`.
- [x] Over-long quotes truncated to `MAX_QUOTE_WORDS` (30 → 50) instead of dropped; <2 words still `quote_length`. Prompt version → `deep-research-v3`. Verifier/abstention unchanged.

## 2026-09-28 — Deep Research removal reasons (PR opened, not merged)
- [x] `verify_draft` counts why things were removed (bad_label / quote_not_found / quote_length per citation; no_citations_left / verifier_unsupported / verifier_no_verdict per claim), logs `kept= removed= reasons=` once per run, and emits `done.removalReasons`. Counting only.
- [x] `evals.run` records `removal_reasons` per result (null when absent)
- [x] Web Deep Research abstained card: own titles for `out_of_scope` and `ranking_unavailable`

## 2026-09-28 — Deep Research abstention fixes (PR opened, not merged)
- [x] fix(rag): Deep Research abstains `ranking_unavailable` when the cross-encoder did not run (any `reranker:*` marker), instead of abstaining on an RRF score
- [x] Planner labels scope (in_scope / non_ph_law / future_or_hypothetical / nonsense, strict JSON + Pydantic); anything but in_scope abstains `out_of_scope` before retrieval. Prompt version → `deep-research-v2`
- [x] `deep_research_max_candidates` 40 → 30; new `deep_research_rerank_timeout` (30 s) for Deep Research's one rerank; /answer keeps `reranker_timeout` 20 s
- [x] Web + mobile abstention copy for the two new reasons (clients map by string with a fallback; no enum change)

## 2026-09-27 — Statute corpus repair follow-ups (PRs opened, not merged)
- [x] #516 fix(api): the index-rebuild `_reindex` copy runs as a polled task (no client retry, deadline + cancel); vector backfill batch default 32
- [x] #517 feat(worker): `reseed_statutory_document`: re-parse in place keeping section ids, never delete, new version + audit per doc, `needs_decision` flag. Parser drops nested-block echo and collapses duplicate paragraphs.
- [x] #518 fix(api): a stale audio rendition (hash ≠ current text) is regenerated on play (202 pending), never served

## 2026-09-27 — Prompts 6–8 (PRs opened, not merged)
- [x] #511 fix(rag): statute-aware retrieval + BM25 stopword poisoning (45 new tests)
- [x] #512 fix(worker): `_parse_sections` off-by-one + `realign_statutory_sections` (dry-run default, audit log per doc, audio_renditions report)
- [x] #513 Deep Research client follow-ups: mobile reader pinpoint highlight + login/OAuth redirect keeps path+query (open-redirect safe)

## Security Hardening (2026-04-08)

### Section 1: Secure API Documentation & Python Services
- [x] 1.1 Disabled Swagger docs in production (NODE_ENV check in main.ts, nginx returns 404)
- [x] 1.2 Added internal API key auth to all Python services:
  - Created `shared/auth.py` with `verify_internal_key` dependency in RAG, OCR, Embedding services
  - Added `internal_api_key` to all three service configs
  - Added `Depends(verify_internal_key)` to ALL routers (12 RAG, 5 OCR, 1 Embedding)
  - Added X-Internal-Api-Key header to NestJS client services (ocr-client, ai-answers, embedding-client)
  - Added env vars to docker-compose.prod.yml
- [x] 1.3 Removed hardcoded credentials (minioadmin defaults, dev-internal-api-key)

### Section 2: Harden CSP, Security Headers, Fix XSS
- [x] 2.1 Removed 'unsafe-inline' from script-src, added font-src, base-uri, form-action
- [x] 2.2 Replaced weak ssl_ciphers with explicit modern cipher suite
- [x] 2.3 Changed camera=(self) to camera=() in Permissions-Policy
- [x] 2.4 Added DOMPurify sanitization to search-result-card.tsx and scans/search/page.tsx
- [x] 2.5 Added withSecurityHeaders helper to Next.js middleware.ts

### Section 3: Fix Dependency Vulnerabilities
- [x] Added pnpm.overrides for handlebars, tar, picomatch, node-forge
- [x] Updated nodemailer

### Section 4: Enforce Production Security in NestJS
- [x] 4.1 Added production RS256 requirement check in auth.service.ts
- [x] 4.2 Added @Throttle(60 req/min) to all 6 public document GET endpoints
- [x] 4.3 Added @Throttle(30 req/min) to search, citation, suggestions endpoints

### Section 5: Harden Python Services
- [x] 5.1 Added Image.MAX_IMAGE_PIXELS = 100_000_000 to scorer.py and enhance.py
- [x] 5.2 Added magic byte validation for uploaded images in OCR router
- [x] 5.3 Added ALLOWED_DOMAINS frozenset and _validate_url to base fetcher + all 4 concrete fetchers
- [x] 5.4 Changed query logging to log only query_length (no PII)

### Section 6: Docker Network Segmentation
- [x] Added 4 bridge networks: frontend, backend, ai, storage
- [x] Assigned each service to appropriate networks

### Verification
- [x] pnpm lint — pre-existing eslint PATH issue in @libertasian/types (not from changes)
- [x] pnpm --filter api test — 2434 passed, 30 pre-existing failures in analytics-aggregation
- [x] pnpm --filter web build — successful
- [x] ruff check on RAG, OCR, Worker — no new errors from changes (E402 fix committed)
- [x] mypy on RAG service — all errors pre-existing (missing stubs, generic types)

### Commits
1. `14a9503` security: protect Swagger docs, add internal auth to Python services, remove hardcoded credentials
2. `aeb6bd3` security: harden CSP and cipher suites, sanitize HTML rendering, add security headers
3. `8cbdf05` security: upgrade vulnerable dependencies
4. `f4f6b92` security: enforce RS256 in production, add rate limits to public endpoints
5. `6f2c869` security: harden OCR service, strengthen URL allowlisting, reduce PII logging
6. `1a0f9f7` security: add Docker network segmentation
7. `77a6026` fix: move PIL pixel limit after imports to fix E402 ruff errors

---

## OpenAI API Integration + Admin AI Settings Panel (2026-04-08)

### Part 1: Switch Generation Layer from vLLM to OpenAI API
- [x] 1.1 Added `openai>=1.60.0` to `services/rag-service/pyproject.toml`
- [x] 1.2 Updated `services/rag-service/src/config.py` with OpenAI settings (api_key, model, timeout) + vLLM fallback
- [x] 1.3 Rewrote `services/rag-service/src/core/generation.py`:
  - AsyncOpenAI client (lazy singleton) when `openai_api_key` is set
  - vLLM httpx fallback when no API key
  - Redis token usage tracking (HINCRBY `llm:usage:{YYYY-MM}`)
  - Budget enforcement via `llm:config:monthly_budget_usd` Redis key
  - MODEL_PRICING dict for cost estimation
  - Same public function signatures (`generate_completion` -> str, `stream_completion` -> AsyncIterator[str])
- [x] 1.3b Added `BudgetExceededError` to `services/rag-service/src/shared/exceptions.py`
  - Global FastAPI exception handler in `main.py` returns HTTP 503
  - Answer router re-raises before catching `RagPipelineError`
- [x] 1.4 Updated `.env.example` with `RAG_OPENAI_API_KEY`, `RAG_OPENAI_MODEL`, `RAG_OPENAI_REQUEST_TIMEOUT`

### Part 2: Admin AI Settings Panel
- [x] 2.1 Added `AiSettings` model to Prisma schema + User relation
- [x] 2.2 Created NestJS `AiSettingsModule` (service, controller, DTOs, model-runs endpoint)
- [x] 2.3 Created `ingestion-scheduler.service.ts` in sources module
- [x] 2.4 Created admin AI Settings web page with usage tracking and ingestion scheduling

### Part 3: Budget Alert Notifications
- [x] Created `budget-alert.ts` email template
- [x] Added `checkBudgetThresholds()` to AiSettingsService (75%, 90%, 100% thresholds)

### Part 4: Internal Model Runs Endpoint
- [x] Created `POST /api/v1/internal/model-runs` (InternalApiGuard, no JWT)
- [x] Records model run in `model_runs` table

- 2026-11-22: Android vC21 (1.0.3) verified by user on internal track; promoted to production (PH + US) and sent for Google review.

- 2026-11-22: Android vC21 (1.0.3) verified by user on internal track; promoted to production (PH + US) and sent for Google review.
- 2026-11-22: iOS 1.0.4 (build 39) built with post-purchase confirmation + manage/cancel subscription; version created in ASC, What's New set, submitted for App Review (auto-release on approval).
- 2026-11-22: PR #554 (subscription bought on other platform/web shows 'Your plan is active', no buy/manage) and PR #555 (device limits phase 1: Pro 3 / Edu 2, LRU eviction, X-Device-Id headers, ToS clause) merged; API+web deployed to prod with DEVICE_LIMITS_ENABLED=true. Competitor research: Jur.ph 3 devices; Digest PH/Anycase/CD Asia no published cap.
