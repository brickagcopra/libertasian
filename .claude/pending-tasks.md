# Pending Tasks

## Website passes via PayPal (account opened 2026-12-23, PR #592)
- [x] USER (CEO, the account representative): fix the PayPal business name to exactly "LIBERTASIAN INC." (Account Settings > Business information). Confirmed by the user 2026-12-24.
- [ ] USER (CEO), optional: Lift Limits (https://www.paypal.com/unifiedsettings/liftLimits). Limits seen 2026-12-24 do not block passes: receiving and balance unlimited, withdrawal PHP 2M a month, sending PHP 246k a year.
- [x] Bank account linked (confirmed by the user 2026-12-24).
- [ ] Waiting for PayPal to approve the account.
- [x] Phase 1 (API) built: `apps/api/src/modules/web-passes` — PayPal Orders v2 client (redirect flow, no JS SDK so CSP unchanged), `POST /web-passes/orders` {plan, period} -> approveUrl, `POST /web-passes/orders/:orderId/capture` -> grants pass, `GET /web-passes/availability`, public `POST /web-passes/webhooks/paypal` (verified via PayPal verify-webhook-signature; CAPTURE.COMPLETED grants, REFUNDED/REVERSED revokes). Pass = subscription provider 'paypal', providerSubscriptionId `paypal_pass:<orderId>`, ACTIVATE then REQUEST_CANCEL so the lifecycle processor expires it at period end (Free fallback + expiry email). Payment row provider 'paypal', paymentType one_time, metadata.kind 'web_pass'. Refuses if org has any accessible non-free plan (409 plan_already_active). Prices in `web-pass-catalog.ts` must match web `storePrices.*.appStore`.
- [x] Phase 2 (web) built + deployed (PR #595, prod 2026-12-24): /checkout `PayButton` reads public `GET /web-passes/availability` (now its own unguarded controller); signed out -> "Sign in to pay" -> /login?from=/checkout?…; signed in -> POST /web-passes/orders -> redirect only to an https *.paypal.com approveUrl; 409 plan_already_active and 503 handled; `cancelled=1` notice; register link carries ?from= back to checkout. `/checkout/paypal/return` (auth-only, middleware keeps ?token= through login) captures once -> granted / pending (Check again re-captures; API is idempotent) / declined / retry / invalid. Static `webPasses.checkoutOpen` removed.
  - [ ] Not yet clicked through in a browser against a sandbox PayPal app (needs Phase 3 credentials).
- [ ] Phase 3: USER creates a PayPal REST app (developer.paypal.com > Apps & Credentials) for sandbox AND live; webhook URL https://api.libertasian.com/api/v1/web-passes/webhooks/paypal with events PAYMENT.CAPTURE.COMPLETED/PENDING/DENIED/DECLINED/REFUNDED/REVERSED. Prod .env: PAYPAL_ENV, PAYPAL_CLIENT_ID, PAYPAL_CLIENT_SECRET, PAYPAL_WEBHOOK_ID, WEB_PASS_CHECKOUT_ENABLED (production refuses orders unless PAYPAL_ENV=live). Sandbox end-to-end test locally first.
  - Checked 2026-12-23: no PAYPAL_* or WEB_PASS_* values set locally or on prod; public webhook route answers at the /api/v1 URL above.
  - [x] Sandbox end-to-end in the browser (2026-12-23, local, throwaway DB `paypal_sandbox_test`): sign-in round trip, cancel, declined card, guest card payment (Mastercard 2223000048400011) -> Edu pass for 30 days, reload grants nothing twice, second purchase 409, Edu limits correct with PAYWALL_ENFORCED_WEB=true. Fee in sandbox PHP 31.97 on 499.
  - [x] Webhooks tested with real sandbox deliveries: REFUNDED revokes the pass (org back to Free), COMPLETED after the return grant is a no-op, repeat delivery is a no-op, tampered body 400, failed grant answers 502 and the redelivery finishes the same pass (#597). Not exercised: PENDING, DENIED, REVERSED, partial refund.
  - Tunnel note: localhost.run never received PayPal's deliveries; `ssh -p 443 -R 0:127.0.0.1:PORT a.pinggy.io` did within seconds. Refund returned PHP 0.00 of the PayPal fee.
  - [x] Invoice promise removed from /checkout, the return page and /pricing (no invoice is produced for passes).
  - [ ] USER: ask the accountant (research 2026-12-24, RR 7-2024 Sec. 6 and RR 11-2025 Sec. 4, read from third-party copies): are we micro (all gross sales under PHP 3M, app stores included)? Do we hold an ATP and unused registered invoices? May a scan of the paper invoice be emailed? Percentage tax/exempt breakdown? How are refunds documented? Plan: printed invoices by hand, recorded in Admin > Pass Sales. No invoice software (it would need BIR registration first).
  - [ ] Merge + deploy the BIR Registration Seal Badge in the public footer (web only). RMC 38-2026 lets the badge stand in for the certificate; the grace period reportedly ended 2026-10-31.
  - [ ] Show the same badge in the mobile app (the circular also names applications); goes with the next app release. Ask the accountant whether the store listings need it.
  - [ ] USER: get the registered invoices from the Philippines: a photo of one blank invoice and the ATP, to check they are BIR-registered invoices and not only official receipts.
  - [x] Admin > Pass Sales viewed on prod by the user (2026-12-24).
  - [x] /settings/billing and the /settings/members plan card describe a pass as a one-time purchase (no "Billed monthly", "Cancels at period end" or auto-renew text); end date uses Manila time like the return page. Not yet viewed in a browser with a real pass.
  - [ ] PayPal's guest card form has "create your PayPal account" on by default (asks for a national ID); consider a hint on /checkout.
- [ ] Gaps to decide: receipt email for passes; refunds are issued in the PayPal dashboard (webhook revokes access).
- [ ] Next app release (iOS + Android): ships the popup and the server check before the store sheet. Test on a device with an account that holds a pass. Until then installed versions only hide the plans once they have refreshed the account.
- [ ] Later: a local gateway for GCash/Maya (PayPal has none). Xendit and HitPay both declined.

## Billing: app stores only (decided 2026-12-13, PR #585)
- [ ] When a store price changes in App Store Connect / Play Console, update `businessInfo.billing.storePrices` (homepage-content.ts) — /pricing shows those figures (PR #587). The `plans`/`plan_prices` rows (Pro ₱999, Edu ₱299) are no longer what customers see for Edu/Pro.
- Paddle DECLINED (2026-12-13): "professional advice or services subject to professional or regulatory oversight". PH gateways never activated. Decision: no web checkout; Edu/Pro sold only as IAP (App Store / Google Play via RevenueCat); Team/Enterprise by email + direct invoice. WEB_CHECKOUT_ENABLED stays false.
- [ ] USER: confirm App Store Connect + Play Console prices for com.libertasian.{edu,pro}.{monthly,annual} match /pricing (299/999 monthly, 2,990/9,990 annual).
- [ ] USER: close/abandon the Paddle account (display name "Libertasian LLC") so it is not left half-onboarded.
- [ ] Team/Enterprise invoicing: no process yet (who issues the BIR invoice, how payment is received, how the plan is granted — admin grant on the org?).
- [ ] Optional: check that GCash shows on the Google Play payment sheet for our subscriptions (real device, back out before paying).

## Drafting skills across 15 PH practice areas (PR #574, deployed 2026-12-13)
- [ ] Signed in as an entitled account on prod: open web /workspace/pleadings, check the Skill Library counts, then generate one draft per new category (contract, affidavit, letter, opinion, corporate_document, regulatory_filing, policy) and read the output + citations.
- [ ] Mobile half (Skill Library screen, area/search chips, guidance panel) ships with the NEXT store build.
- [ ] Draft Word/PDF export (PR #577, deployed 2026-12-13): open a real exported .docx in Word and LibreOffice to check caption table and footer page fields; mobile download button ships with the next store build. Attorney check of the inserted placeholder blocks (counsel block, jurat, acknowledgment wording).
- [ ] Re-seeding prod later: `seed:pleading-templates` cannot run in the prod image (no ts-node). Bundle it: `esbuild prisma/seed-pleading-templates.ts --bundle --platform=node --external:@prisma/client`, scp to prod, `docker compose run --rm -v /tmp/x.js:/app/x.js:ro --entrypoint node api x.js`.
- [ ] Attorney review of template content before marketing it. Agents flagged items to spot-check: Labor Code renumbered articles (DA 1 s.2015); SK officials' election-contest forum; RCC section pinpoints; all "confirm current" checklist items (DMW-SEC vs POEA-SEC 2010, RA 12009 / RA 11966 IRR periods, NPC circulars, PCC thresholds, BIR RRs/RMOs).
- [ ] Inline `[SOURCE_ID§SECTION]` markers in generated content are not yet validated (only the structured citation lists are filtered).
- [ ] Possible follow-ups: per-area entitlement/pricing (the reference site sells per area); DOCX export of drafts; more skills per area (reference has ~30/area, we have 10–17).

## LLM provider cost review (investigated 2026-12-11, no code yet)
- Cheaper Inference (Keak AI): rejected for now. "Free" models are unidentified with no benchmarks; default terms retain prompts and allow "improve the Services"/dataset use; no SLA, $100 liability cap. Discounts 15–60% (gpt-5.6-luna $0.080/$0.481 vs our gpt-6-luna direct $0.10/$0.50); ZDR costs more. Savings ≈ $10–25/mo at current volume.
- [ ] OpenAI Flex for background jobs (`service_tier="flex"`, 50% off). Candidates: Celery ingestion digest/doctrine/classification, derivative MCQ/essay/flashcard/outline/doctrine, bar-exam answers, non-`on_demand` case digests. Keep default tier for /answer, deep research, apps/api sync + BullMQ user jobs, `on_demand` digests.
  - Changes: tier param in rag `generation.py` (`generate_completion_with_usage`/`_openai_generate`, skip for vLLM; or derive from `scope`); longer OpenAI timeout for flex (≈15 min) + worker `rag_request_timeout` (180s) — avoid rag outliving worker retries; flex 429 "resource unavailable" → long backoff or fall back to default tier (keep `_is_quota_exhausted` quota-only); tier-aware pricing in rag `MODEL_PRICING` and worker `pricing.py` (else budgets overstate 2x); plumb `trigger_type` through `derivatives.poll_pending_jobs`; bar-exam chunk of 20 may exceed Redis 1h visibility_timeout under flex → shrink chunk.
  - Batch API fits the same jobs but needs an async submit/poll design. Value is ~0 until generation resumes (no new legal_documents since 11-04, see below).

## Tester feedback: home screen + library (2026-12-11)
- [ ] Home legal-concern redesign (PR #566) is merged + API deployed; ships to users with the NEXT store build (EAS iOS + Android). Unverified: whether prod OpenSearch docs carry `bar_subjects` tags (if sparse, subject chips narrow Full Text to few/zero results); check with an authed `POST /search {query, barSubject:'criminal_law'}`.
- [ ] PR #571 merged (e2268c9f) + api/web deployed 2026-12-12 00:40Z; mobile half ships with the NEXT store build. Prod smoke (anonymous = free tier): SC issuance group returns A.M.s, barSubjectCode=criminal_law returns RPC/PD rows, bad type 400. Still to check signed in as an entitled account: Jurisprudence group lists decisions; web /search chip narrows Full Text.
  - Streak strip shows the STUDY streak (study sessions + reviews); there is no per-day history API, so the 7-day dots are not rendered (prop kept). A reading streak would need its own tracking.
  - SC issuance types other than administrative_matter are NOT in API FREE_DOCUMENT_TYPES, so free accounts see only A.M.s under SC Issuances. Product call: make issuances free like other statutory material?
- [ ] **SC issuances crawler DEPLOYED (PR #568 merged 99bbf877, prod 2026-12-11 19:05Z). NEXT: check the first scheduled run (cron 0 6 * * *): ingestion job finished, ~202 docs created, how many auto-published vs human review, PDFs stored as raw.pdf, page ranges on sections, search with the new doc-type filters.**
  - Fetcher `sc_issuances` (worker `src/fetchers/sc_issuances.py`): WP REST listing of categories 57,56,58,55,59,1319,53 (one endpoint, full read daily, ~5 requests); PDF text via the EXISTING ocr-service `/pdf/extract` (PyMuPDF + Tesseract per image-only page; no pypdf needed); sections keep page_start/page_end (`parsers/paged_text.py`); raw PDF stored as `raw.pdf`, checksum over PDF bytes. Live run 2026-12-11: 202 of 411 posts ingestible (A.M. 64, OCA circ 43, memo orders 32, B.M. 31, adm circ 17, SC AO 9, adm cases 6).
  - Skipped on purpose: COVID-19 + work-suspension memo categories, multi-PDF hub posts, posts with no PDF, bar-category posts without a B.M. number (passers' lists), and G.R. decisions + separate opinions in category 53 (41 posts).
  - New doc types: administrative_circular, sc_administrative_order (NOT administrative_order: that is Malacanang's, feeds the Study "Executive issuances" tab), memorandum_order, oca_circular, bar_matter — in packages/types, filter options and the mobile "Rules" chip group.
  - Pipeline changes: FetchedContent raw_bytes/pages/section_style/ocr_confidence; `authoritative_fields` stop extract_metadata guesses (ponente "dated", truncated A.M. gr_no); validate_and_publish now reads ocr_confidence from the latest version's extracted_json (was hardcoded None).
  - TLS: bundled intermediate as `.crt` (`*.pem` is gitignored). Brotli: the site Brotli-encodes PDFs and httpx can't decode br without the brotli package → fetcher sends Accept-Encoding gzip, deflate. NOTE: base DEFAULT_HEADERS still advertises br for every other fetcher.
  - Migration 20261211120000_add_sc_issuances_source (source high/official, endpoint, schedule entry 0 6 * * * appended) — dry-run on prod in a rolled-back tx: applies once, idempotent, keeps admin crons.
  - Deployed: migrate + rebuild worker-service/worker-beat + api/web. First run creates ~202 docs → derivative generation (small LLM cost).
  - Follow-ups: separate opinions from category 53 (need opinion-aware dedup); 22 posts have no date in the summary header (extract_metadata takes it from the PDF; else human review); reader hides the digest UI only for codal types — decide for issuance types; leaf cert expires 2026-12-21, re-check the chain after renewal.
- [ ] Jurisprudence coverage gap (prod 2026-12-11): ZERO decisions before 1980; 2020s only 1,388 (110 draft). Lawphil fetcher follows only current+previous year. A year-index backfill (1901–1979, 2020–2025) is the biggest "more jurisprudence" lever.
  - 2026-12-11: no code needed. Probed the Lawphil fetcher locally on jan1902 (8), mar1925 (27), jan1965 (28): discover returns Supreme Court, G.R. No., date; fetch_content 200. Run it as backfill batches (web /admin/backfill, source slug lawphil, one per decade, budget ceiling per batch) — each new doc also triggers derivative generation (LLM cost).
  - STARTED 2026-12-12 ~01:00Z via /admin/backfill (user approved caps): "LawPhil 2020-2025" ($25 cap) and "LawPhil 1970-1979" ($50 cap), both start-immediately, status enumerating. Real past cost: 2010-19 $71.68 / 9,930 candidates (~$0.007/decision, on gpt-4o-mini; now gpt-6-luna). Fetches run only in the 13:00–18:00 America/New_York window. NEXT: check progress/spend; if a batch halts at its cap, compute $/decision from it and raise the cap (PATCH budget) or stop; then decide 1960s and earlier.

## Lawphil court mislabel + 8,938 stranded drafts (found 2026-12-11)
- "Ingestion stall since 11-04" was NOT a pipeline bug: SC E-Library simply posted nothing new (1,386 found/day, 0 created) until 2026-12-11 07:01 UTC, when 26 decisions were created and auto-published (verified). Lawphil re-reads 87 known items/run.
- Drafts are 8,938 (not 13k), all Lawphil, all blocked ONLY by `metadata_confidence` (court NULL; dry-run --limit 1000 → 1000/1000 human_review, 0 publish).
- Lawphil court came from header text (first court mentioned): of Lawphil rows, 13,213 "Court of Appeals", 6,641 "RTC", 873 Sandiganbayan/CTA — all actually SC (/judjuris/). Breaks the Supreme Court search filter.
- [x] PR #567 merged (481fcb4f) + worker-service/worker-beat deployed 2026-12-11.
- [x] DB repair 2026-12-11: 29,665 Lawphil /judjuris/ rows → court 'Supreme Court', one audit row each (`document.court_repaired`).
- [x] OpenSearch: update_by_query (court + court_key only, no re-embed) on the 20,727 published ids — keyword 380,570/380,570, vector 380,044/380,044, 0 conflicts/failures.
- [x] Draft publish backfill DONE 2026-12-11 15:49Z: 44,006 published, 1 draft left (Gabatan v. Ahlgren, G.R. 248685, needs_review). OpenSearch keyword index holds all 44,006 published ids (the chunk-3 index failure had healed). court_key supreme_court ≈ 43,864 docs vs 43,877 in PG (cardinality is approximate); search with court filter returns hits. The draft has 15 stale chunks indexed as court_of_appeals/is_published=false — invisible (search filters is_published), corrected on reindex.
- [ ] decision_date for Lawphil rows is month-level (always the 1st, from the URL) — consider extracting the real date.

## Web billing (2026-12-04)
- [ ] BLOCKED on Maya (or other gateway) approval: put the live key on prod, then set WEB_CHECKOUT_ENABLED=true and test a real cancel-at-period-end end to end. Maya is not yet an adapter (PAYMENT_PROVIDER accepts xendit|paymongo only), so a Maya approval also needs a Maya PaymentProvider implementation.
- [ ] Watch for complaints from web users who lost Supreme Court decisions when PAYWALL_ENFORCED_WEB went on 2026-12-05. Rollback: restore `/opt/libertasian/.env.bak-20261205-webpaywall` (or set PAYWALL_ENFORCED_WEB=false) + `up -d --no-deps api` + nginx reload.
- [ ] Mobile 1.0.6 not yet submitted to either store (1.0.5 is approved, so it can go now).

## Email verification (PR #561, 2026-11-23)
- [ ] Prod EMAIL_VERIFICATION_REQUIRED=true (backup `.env.bak-20261123-*`). Rollback: set false + `up -d --no-deps api`.
- [ ] Mobile verify-email screen ships in 1.0.6 (iOS b42 / Android vC25, built 2026-11-23, on TestFlight + Play internal). Submit 1.0.6 to both stores AFTER 1.0.5 is approved (only one iOS version in review at a time; Android: promote vC25 to production). Until then app users verify via the email link.
- [ ] Optional: per-email wrong-code attempt cap on POST /auth/verify-email (today only the 60/15min per-IP auth backstop); purge or remind the 27 old unverified accounts (needs user OK before any bulk email).

## App stores (checked 2026-11-20)
- [x] App Review UGC (1.2) + AI-data (5.1.2(i)) gaps FIXED in PR #544 (merged 8a8d042b, deployed to prod 2026-11-20: migration `20261120120000_add_feed_comment_reports` applied, api+web rebuilt and healthy).
- [x] Moderation queue BUILT (branch feature/moderation-queue): web `/admin/moderation` (Queue | Sanctions | Log + case detail), API `/admin/moderation/*`, auto-hide at 3 reports, moderator emails (new case + 09:00 Manila daily summary), community sanctions (warn / suspend 1-30d / ban). Also closed the hole where every workspace owner held `community:moderate` (migration 20261121130000).
- [ ] Moderation follow-ups (nice-to-have): reporter-accuracy weighting; keyboard shortcuts (j/k, d/r) in the queue; `/admin` shell admits `isPlatformAdmin` only, so a pure `community:moderate` grant (no admin:*) can't open the page (admin + editor roles are fine today); community flags have no per-user uniqueness (the 20/day cap now bounds it). Appeals reach users only from app builds that include Settings › Community standing (next build after 1.0.3 b35); older builds get the notice text but tapping it routes nowhere.
- [ ] Small leftovers: the Report button shows on your own community items; ratings/reviews are not displayed anywhere, so `community_rating` flags are unused; `NSPhotoLibraryAddUsageDescription` is unused (app.json); the search AI summary has no disclaimer.
- [ ] Prod `npx prisma` inside the api container pulls a newer Prisma major ("Use the replacement: prisma db migrate") and applies NOTHING. Use `node node_modules/.pnpm/prisma@6.19.2_typescript@5.9.3/node_modules/prisma/build/index.js migrate deploy --schema prisma/schema.prisma`. deploy-production.yml line 181 has the same bug.
- [x] Play: production access GRANTED 2026-11-21 (email received; re-applied 2026-11-20).
- [ ] Play production release: nothing is live on production yet. Smoke-test 1.0.3 vC18 (SDK 58) from the alpha track on a device (sign-in, audio, purchase), then Play Console → Test and release → Production → create release from vC18 (or promote from Alpha), fill "What's new", staged rollout (e.g. 20%), send for review. `releaseStatus` is ALREADY `completed` in eas.json (flipped 2026-08-18); only `track` is still `alpha` — decide whether future `eas submit` targets production or keeps going through alpha + promote.
- [x] eas.json `submit.production.android.track` switched alpha -> production (2026-11-21, PR #548). `eas submit` now sends Android straight to production review; use `--profile internal` for device tests.
- [ ] (step 3 DONE: PR #548, API deployed) Android has NO purchase/subscription option (user-confirmed on vC18 2026-11-21). Cause: no `EXPO_PUBLIC_REVENUECAT_ANDROID_KEY` in the eas.json production build env, on purpose, because Play has zero subscription products (needs a payments profile). Fix: (1) create Play subscriptions com.libertasian.pro.monthly/.annual + edu.monthly/.annual with base plans and PH prices; (2) import them into RevenueCat, attach to the same entitlements/offering as iOS; (3) CODE: RevenueCat reports Play subs as `subscriptionId:basePlanId`, but `isStoreProductId` in apps/mobile/src/features/purchase/products.ts matches the exact iOS ids, so every Play product would be dropped; check the API webhook product mapping as well; (4) add the Android key `goog_VjSuppDTBPHUMUULFkfgFSdkoxL` to the build env, rebuild, test with license testers.
  - [x] Code fix 2026-11-21 (PR #548 merged 3c5be6f0, API deployed): mobile `toStoreProductId` (products.ts, used in use-offerings.ts) + API `resolveStoreProduct` accept `<subId>:<basePlanId>` only when basePlanId == billing period; RevenueCat pull rejoins `product_plan_identifier`. Mobile purchase 113/113 (incl. new cases), API store-purchases 208/208, tsc clean both apps. Decision: release waits for Android purchases.
  - [x] Play Console 2026-11-21: 4 subscriptions created + ACTIVE, each with one auto-renewing base plan `monthly`/`annual`, all 178 countries, no offers/trials (iOS has none). PH prices: Pro ₱2,000 / ₱20,000, Edu ₱500 / ₱5,000 (user chose round-up: Play charms PH to ₱50 steps after 12% VAT, so iOS ₱1,990/19,990/499/4,990 can't be matched). Abroad derived from the PH pre-VAT base (US: $27.99 / $279.99 / $6.99 / $69.99). Grace 7d monthly / 14d annual (Play defaults). Optional: subscription benefits text not filled.
  - [x] RevenueCat import + entitlements + offering, Android key in eas.json, vC19 on the internal track, prod STORE_PURCHASE_AVAILABLE_ANDROID=true (2026-11-21).
  - [x] Device test passed on vC19 (purchase completed 2026-11-21).
  - [ ] vC21 SENT TO GOOGLE REVIEW for PRODUCTION (2026-11-22): user verified on device; promoted internal -> production in Play Console (eas submit fails: "version code already uploaded"), countries = Philippines + United States (same as iOS; also applies to Open testing, which shares targeting), "What's new" added, hardware-features warning (screen.portrait, wifi) ignored. Managed publishing OFF -> goes live automatically once approved (usually <= 7 days). Follow-up: check Publishing overview / email for approval or rejection.
  - [ ] iOS: the live 1.0.3 lacks #550 (post-purchase confirmation) and #552 (manage/cancel). Needs a new iOS build + App Review; bump marketing version past 1.0.3 (approved) per eas_remote_versioning memory.
- [ ] iOS 1.0.3 build 38 (Expo SDK 58, Xcode 27.2) SUBMITTED FOR REVIEW 2026-11-21 9:48 AM — 'Waiting for Review'. PR #547 merged (d29999fb). Watch for the App Review result email (up to 48h). Android 1.0.3 vC18 (SDK 58, compileSdk 37) built and SUBMITTED to Play alpha track as completed release (EAS submission 202c9c8d, FINISHED); vC17 failed on compileSdk 36. Not device-smoke-tested before submit (user's call): if review or users report audio/sign-in/purchase issues, start there.
- [x] Apple: updated Developer Program License Agreement accepted (user, 2026-11-21); agreements Active.
- [ ] Apple App Compliance: China mainland REMOVED from availability 2026-11-20 (96 → 95 regions; Apple said it takes effect within 24h). Re-check the App Compliance page after 2026-11-21: the Security Assessment + AIGC "Missing Info" rows should clear. If they persist, they only apply to China mainland distribution, so they are not blocking.
- [x] Apple age rating answered 2026-11-20 (Shared Location No, Dating No; UGC + Social Media corrected to Yes because the Feed has posts/comments). 18+ override kept.

## OpenAI gpt-4o-mini retirement — DEADLINE 2027-01-14 (evaluated 2026-11-19)
- [x] Evaluated gpt-6-luna on prod 2026-11-19 (temp container, golden set + dry-run replay of 6 worker job types; results in prod `services/rag-service/evals/results/20261119-*.json`).
- [x] Prompt fixes both models need (#540, merged + deployed 2026-11-19): classification prompt now names the `assignments` schema (luna failed 4/4 → 12/12); answer prompt v1.5 makes a whole-answer "passages don't address it" refusal emit INSUFFICIENT_SOURCES (luna must-abstain recall 1/5 → 3/5; remaining 2 are honest partial answers).
- Findings: /answer on luna is faster (p50 12.3s vs 13.7s), hit@k +0.025, citation validity 100%, fewer citations per answer (2.8 vs 3.5). Classification: luna primary differed on 4/12 docs and luna was right on all 4 (procedural cases → remedial_law, search-warrant case → political_law); mini almost never assigns secondaries. Essay: luna abstained on 2/4 (passages lacked the court's reasoning). MCQ/flashcard/doctrine/digest: 4/4 pass on both.
- Cost: luna output tokens 1.3–1.5x for most jobs, 2.4x for ingestion digests. Projected over the 90-day job mix ≈ $127 vs $133 on mini (digests +23%, others cheaper). Latency on bulk jobs +10–60%.
- [x] Switched 2026-11-19: prod `.env` RAG_OPENAI_MODEL=gpt-6-luna (backup `.env.bak-20261119-pre-luna`), rag-service recreated, smoke completion returned model_name gpt-6-luna. Repo defaults (`config.py`, `.env.example`, `seed.ts`) aligned. No test asserted the default. Rollback: restore that line + `docker compose -f docker-compose.prod.yml up -d --no-deps rag-service`.
- [ ] Watch model_runs + essay abstain rate + budget through 2026-11-27. Prod cron (23:55 UTC, self-stops after 11-27) writes `~/luna-watch/<date>.txt` on libertasian-prod via `~/luna-watch/luna-watch.sh`. Read with `ssh libertasian-prod 'cat ~/luna-watch/*.txt'`. CAVEAT: prod has had NO organic generation since 11-04 (newest legal_document 2026-11-04 although crawls complete 50 jobs/day; classification sweep finished 11-12; zero LLM spend 11-13..11-18), so the week may show nothing. Baseline: mini essay abstain 15/35,767 (0.04%).
- [ ] Essay abstain on luna is 8/60 (13.3%) in a dry-run replay over docs mini had completed (2026-11-19, `/tmp/essay60.json` in worker-service). All 8 reasons say the source is truncated before the court's reasoning, and they are right: `build_sections_text` cuts every section at MAX_SECTION_WORDS=800 (essay, mcq, flashcard, subject_outline), and 96.2% of the 35,503 essay source docs have a section over 800 words (the 8 abstained docs have 1,958-9,875-word sections). So mini wrote most essays from the first 800 words. Decide: raise/replace the cap (token cost) or select the reasoning section instead of the head. Measure on live rows before changing.
- [x] Why no legal_documents since 2026-11-04? Upstream had nothing new; 26 created 2026-12-11 (see "Lawphil court mislabel" section).
- [x] Deep-research planner/verifier → gpt-6-luna with reasoning_effort="none" (branch fix/deep-research-planner-verifier-luna). Every non-reasoning OpenAI chat model (4o, 4o-mini, 4.1, 4.1-mini) also shuts down 2027-01-14, so no non-reasoning successor exists. Shadow eval on prod 2026-11-19 (45 golden questions, same inputs to both): 0 reasoning tokens, 0 empty/length replies, JSON 45/45 + 39/39; planner scope agrees 44/45 (the 1 diff: mini wrongly refused answerable tax-05); verifier is stricter (rerun: 5/149 claims mini-supported → luna-unsupported, 4 of 5 correctly catch details absent from the evidence); ~20% cheaper, +0.5s p50 per call. Rollback until 2027-01-14: DEEP_RESEARCH_{PLANNER,VERIFIER}_MODEL=gpt-4o-mini.
- [ ] Optional: Batch/Flex (50% off) for backfill-scale jobs; consider luna only for digests if cost matters.

## Corpus crawler health (checked 2026-11-19)
- [ ] Official Gazette crawler gets 403 (bot-blocked) on every run; Congress gets a Cloudflare managed challenge (403). Neither has EVER returned a candidate, yet jobs report `completed, errors=0`. Decide: headless browser / official API / alternate source (e.g. senate.gov.ph, elibrary statutes), or disable the endpoints.
- [ ] Make a 403/Cloudflare block count as a job error (errors_json), and alert when a source finds 0 records for N days, so silent failures surface.
- [ ] Lawphil runs HOURLY and re-reads the same 87 candidates (found=87 created=0); once or twice a day is enough and is politer to lawphil.
- [ ] RAG /answer end-to-end took 32s on prod (gpt-4o-mini, 8 passages). Profile where the time goes (retrieval vs rerank vs LLM).

## Deep Research device-test builds (2026-09-30, PRs #533 + #534, NOT merged)
- [ ] Review/merge #533 (`submit.internal` profile: Android track internal; production stays alpha/completed).
- [ ] Review/merge #534 (version 1.0.3). iOS build 34 was built from this branch, so main lags the shipped version until it merges.
- [ ] Android 1.0.2 (vC15) is on internal only. The next alpha/production build must be versionCode >= 16 and should carry 1.0.3.

## Section chunks for search (2026-09-29, PR1 #528 + PR2, NOT merged)
- [ ] Review/merge PR1 (`fix/rag-collapse-chunks`) BEFORE PR2 deploys: without it, chunk hits of one section fill several top_k slots.
- [ ] Review/merge PR2 (`feat/api-section-chunks`). Migration `20260929120000_vector_backfill_prune_stale` adds `vector_backfill_runs.prune_stale`.
- [ ] After PR2 deploys: confirm the api boot log shows no "Could not add chunk fields" error (ensureIndexes adds `chunk_index`/`char_start`/`char_end` to the live aliased indices; both mappings are strict).
- [ ] Recreate opensearch with the new limits (memory 6G, heap 2g) before the backfill; vectors grow ~159K -> ~680K.
- [ ] Rebuild (`POST /search/index/rebuild`): keyword rebuilt chunked from Postgres, vector copied. Old physical indices are kept; delete them only after the new ones are verified in use.
- [ ] Backfill: `docker compose -f docker-compose.prod.yml --profile backfill up -d embedding-backfill`, then a `pruneStale: true` run (dry run first for the chunk count; ~602K expected). Stop embedding-backfill when done.
- [ ] Out of scope, found while scoping: dispositive sections are mis-segmented (section segmentation untouched by this epic).
- [ ] Out of scope: `SearchService.bulkIndexDocuments` (`POST /search/index/bulk`) writes document rows with no `plain_text`, wiping their bodies in the keyword index.
- [ ] Out of scope: unpublishing a document leaves `is_published: true` on its keyword/vector rows (the index is not updated).

## Statute corpus repair follow-ups (2026-09-27, PRs #516–#518, NOT merged)
- [ ] Review/merge #516 (async `_reindex` copy with a deadline; backfill batch default 32). New env var `SEARCH_INDEX_COPY_TIMEOUT_MIN` (default 60).
- [ ] Review/merge #517 (`reseed_statutory_document`). Then on prod, between 1 and 6 PM ET, run the dry-run command from the PR body for Evidence, Special Proceedings, Admin Code, NIRC and the 1987 Constitution. Review any `needs_decision` rows and `sections.csv`, then `--commit`.
- [ ] After a re-seed commit: re-embed the changed sections and re-index their OpenSearch chunks (the task does neither).
- [ ] Review/merge #518 (stale audio → 202 + regen on play). Adds one section read + SSML build per ready GET.
- [ ] Parser gap: Rule 72 §1's text is dropped. `Section 1.</b>` has no opening `<b>`, and the text sits before the first recognised marker.
- [ ] Parser gap: unbolded `RULE 128` / `RULE 72` headings (plain `<p>RULE N</p>`) are not section boundaries, so those rule headings get no row.
- [ ] `POST /search/index/bulk` has no DTO (request body not validated).

## Follow-ups after #514 and the codal realign (2026-09-27)
- [ ] POST /search/index/bulk accepts an unvalidated body; needs a class-validator DTO (found in #514 review).
- [ ] Re-seed needed: RoC Evidence, RoC Special Proceedings, Administrative Code 1987, NIRC (skipped by realign, still off by one); 1987 Constitution has doubled paragraphs in 35 rows plus a repeated Art III Sec 3–12 block; 10 first rows empty after realign; Rule 135 Section 1 holds Section 2 text.
- [ ] 5,630 reader audio clips voice pre-realign text (list: prod /home/brick/realign-2026-09-27/commit/audio_renditions.csv); regeneration is a cost decision.

## Deep Research quote matching (2026-09-28, fix/deep-research-quote-matching, PR open)
- [ ] After merge + deploy: re-run the gate5 eval and compare against 16/40 `validation_failed` (quote_not_found 31, quote_length 12, verifier_unsupported 6).
- [ ] `test_routers.py` has 40 errors on main (sync tests request the async `client` fixture, so pytest raises PytestRemovedIn9Warning). This PR did not cause them.

## Deep Research client follow-ups (2026-09-27, after #508 / #509 merged)
- [ ] Review/merge PR #513 (mobile reader pinpoint + login redirect keeps `?q=`, incl. Google OAuth via sessionStorage). One web test (`reader/[id]/page.test.tsx`) timed out under full-suite load; it passes on its own.
- [ ] Web UpgradeBanner → "subscribe in the iOS app" CTA (decided 09-20) before `PAYWALL_ENFORCED_WEB` is set. Applies to Deep Research and Memos. It never shows today: the flag is unset in prod, so every web user counts as pro.
- [ ] 16 pre-existing e2e failures in `subscription-enforcement` + `entitlement-enforcement-gaps`.
- [ ] Duplicate `@types/react` (tsc reports 397 errors on main).

## RAG statute retrieval (2026-09-27, PR #511, NOT merged)
- [ ] Review/merge #511: stopwords removed + citation_text dropped from non-CASE_LOOKUP BM25; statutory doc-level rows excluded; `deep_research_max_per_statute=6`; article/section pinpoint fetch.
- [ ] Verify on prod that the pinpoint lookup finds sections (it assumes labels "Article N." / "Section M."; Rules of Court relies on a "RULE N" heading or a per-rule document).
- [ ] Pre-existing: 40 pytest-asyncio errors in rag `tests/test_routers.py`; 19 `mypy --strict` errors; ruff I001 in `tests/test_retrieval.py`.

## Codal off-by-one repair (2026-09-27, PR #512, NOT merged)
- first_label_missing deviation ACCEPTED by prod review 09-27 (12/24 statute docs lack first label; strict rule would skip half). Realign dry-run + commit + re-embed/reindex are prod-side, not done yet.
- [ ] **Decide:** the first row of each doc is exempt from "skip if label missing" (flagged `first_label_missing`), because the old parser lost each doc's opening paragraph. Accept, or make it strict.
- [ ] After merge: run the dry run on prod, review `sections.csv` (a cross-reference whose text matches the next label can mis-split a row), then `--commit`.
- [ ] After commit: re-embed the changed sections and re-index their OpenSearch chunks; review `audio_renditions.csv`; re-seed to recover each doc's lost first paragraph.
- [ ] Repaired rows keep the "Article N." prefix in their text; freshly seeded rows strip it. Decide whether to normalise.

## Deep Research (2026-09-26, feature/PHASE-1-deep-research-api, PR open, NOT merged)
- [ ] **Acceptance gate before shipping:** run `python -m evals.run --endpoint deep` on prod (45-question golden set) and compare it against the /answer result file with `python -m evals.compare ... --k 8`. It ships only if authority_hit@8 > 0.525, citation_validity = 1.0, and no must-abstain question is answered.
  - **Gate run 2026-09-28 (prod, `--concurrency 1`): FAILED.** authority_hit@8 0.550 (vs /answer 0.475, passes), citation_validity 1.0 (passes), answer_rate 0.650, p50 25 s. Must-abstain answered **3/5** (fails): abs-01 (US Heller case) and abs-02 (German BGB) hit the 20 s reranker timeout and were answered from RRF order; abs-04 (PH tax rates for 2040) was answered. /answer abstained on all three. The 40-passage rerank overran 20 s on 11 of 45 questions.
  - [ ] Review/merge the `fix/deep-research-abstention` PR (fail closed on a degraded rerank → `ranking_unavailable`; planner scope check → `out_of_scope`; `deep_research_max_candidates` 40 → 30; `deep_research_rerank_timeout` 30 s). Then deploy rag-service and re-run the gate. Watch: must-abstain 0/5 answered, authority_hit@8 still > 0.525 at 30 candidates, and the in-scope questions the planner now refuses (should be none).
  - [ ] Review/merge the `fix/deep-research-removal-reasons` PR, then on the gate re-run read `removal_reasons` per question to see which verification step drops claims.
  - [ ] Mobile Deep Research `AbstainedCard` still has one fixed title ("No verified answer") for every reason; the web card's tips list (name the law, use PH terms) also still shows for `ranking_unavailable` and `out_of_scope`.
  - [ ] A deployment without a reranker (`RAG_RERANKER_URL` unset) now abstains on EVERY Deep Research question. Prod has one; check staging/dev before demoing there.
- [ ] Deploy the `20260926120000_add_deep_research_runs` migration. Set `DEEP_RESEARCH_*` env on rag-service if the defaults change, and set `DEEP_RESEARCH_MODEL_ALLOWLIST` to allow `gpt-6-luna`.
- [ ] Optional: set an `ai_research` per-scope budget cap (`llm:config:monthly_budget_usd:ai_research`).
- [ ] Web and mobile clients are built in parallel against the SSE contract. Refusals on `POST /deep-research/stream`: 402 `subscription_required` for free accounts, 429 `quota_exceeded` when the quota is spent. Branch on `code`.
- [ ] Pre-existing e2e drift: `subscription-enforcement` and `entitlement-enforcement-gaps` still expect tier names in the 403 message.

## Follow-ups from the OpenAI quota outage fix (2026-09-26, fix/rag-openai-quota-503)
- [ ] **Pre-existing 422 bug:** `/memos/generate` and `/comparisons/generate` reject every JSON request. Their `strict=True` request models refuse the string values of `memo_type` / `comparison_type` ("Input should be an instance of MemoType"). NestJS sends exactly those strings (`memos.processor.ts:100`, `case-comparisons.processor.ts:121`). Confirm against prod logs, then add `Field(strict=False)` on the enum fields or drop strict mode on those two models.
- [ ] Documents whose doctrine, digest or classification step was skipped with `provider_quota_exhausted` stay unprocessed. Nothing re-selects them automatically, so check the classification and digest backfills cover them.
- [ ] `_check_budget` in rag-service `core/generation.py` still fails CLOSED on a Redis outage (500), while the new quota breaker fails open. Decide whether budgets should fail open too.
- [ ] `chain_post_ingestion` from daily-crawl still fans out LLM tasks during an outage. Each one now costs a cheap 503 with no retry and no OpenAI call. Gate it on `rag_client.provider_quota_exhausted()` if that noise matters.
- [ ] Add alerting on the `llm_provider_quota_exhausted` ERROR log (one per 300s breaker trip).

## Before Merging (from OpenAI API Integration)
- [ ] Run `pnpm --filter api prisma:migrate:dev --name add_ai_settings` to create the actual migration
- [ ] Run `pnpm --filter api prisma db seed` to seed AI settings defaults
- [ ] Add `admin:ai-settings` permission to RBAC seed data (or use existing admin permissions)
- [ ] Test with actual OpenAI API key: set `RAG_OPENAI_API_KEY` in `.env`

## Pre-Existing Issues
- [ ] Fix eslint PATH issue in @libertasian/types package (eslint not recognized)
- [ ] Fix 30 failing tests in analytics-aggregation.service.spec.ts (TypeError: prisma undefined, computeScanToDigestFunnel)

## Future Enhancements (Not in Scope)
- [ ] Add RAG service fire-and-forget call to POST /internal/model-runs after each generation
- [ ] Add rate limit configuration UI in admin panel (currently only ingestion rate limits are seeded)
- [ ] Add usage export/download feature for finance reporting
- [ ] Add per-feature budget allocation (separate budgets for digests vs answers vs memos)
- [ ] Migrate auth token storage from localStorage to httpOnly cookies (deferred from security audit)

  - [ ] iOS 1.0.4 (build 39, EAS eceb05e9, PR #553) SUBMITTED FOR APP REVIEW 2026-11-22 7:29 AM ("Waiting for Review"); carries #550 + #552; "Automatically release this version" is on, so it goes live on approval (Apple says up to 48h). Follow-up: watch for the Apple email; on rejection, read the resolution center.

## Device limits (decided 2026-11-22; research summary in conversation: Jur.ph 3 devices, Chegg 2, Netflix 2-4 streams, Spotify 1 stream)
Policy: Pro = 3 signed-in devices / 2 in use at once; Edu = 2 devices / 1 in use at once; free = no cap. LRU device signed out on a new sign-in over the cap; no swap limit; account = one person, no credential sharing.
  - [x] PHASE 1 DONE + DEPLOYED 2026-11-22 (PR #555, prod DEVICE_LIMITS_ENABLED=true, .env backup .env.bak-20261122-device-limits; migration 20261122130000 applied): X-Device-Id/X-Device-Name headers (web + mobile api clients), refresh_tokens.device_id/device_name migration, enforcement on new sign-in (same-device revoke + LRU eviction by tier), fail-open, env DEVICE_LIMITS_ENABLED / DEVICE_LIMIT_PRO=3 / DEVICE_LIMIT_EDU=2, `sid` claim, sessions list returns deviceName/lastUsedAt/isCurrent, ToS clause (web + mobile terms), LoginEvent+audit `session_evicted`. Deploy API+web, set DEVICE_LIMITS_ENABLED=true in prod .env; mobile header ships in next builds (old builds fall back to fingerprint-only).
  - [x] PHASE 2a: concurrent-use cap CODED + tested on branch feature/device-limits-phase-2-concurrency (see completed-tasks 2026-11-22). Shipped as #556.
  - [x] PHASE 2a SHIPPED: PR #556 merged (ad40a76c), API + web DEPLOYED 2026-11-22 with DEVICE_CONCURRENCY_ENABLED unset (= off).
  - [ ] PHASE 2a enable: flip DEVICE_CONCURRENCY_ENABLED=true in prod .env (back it up) and watch `session_displaced` / `session_concurrency ... failed open` in API logs. Mobile sheet ships with the next app build; until then old builds get a generic error on 409 (consider enabling only after the build with the sheet is live, or accept that). Manual check: two browsers on a pro test account + a third -> oldest gets the dialog; "Use it here" flips it.
  - [x] PHASE 2b SHIPPED: PR #557 merged (93bb3ddd), API + web DEPLOYED 2026-11-22; prod smoke: new routes 401 unauthenticated (exist). Web settings card + mobile Settings > Your devices; API inUse flag, GET /auth/sessions/limits, POST /auth/sessions/revoke-others.
  - [ ] PHASE 2b: signed-in check of web Settings > Your devices on prod; mobile screen + displaced modal ship with the next app build (after iOS 1.0.4 approval -> 1.0.5).
  - [ ] Optional: login-time "choose a device to sign out" prompt instead of auto-LRU.
  - [x] PHASE 2c SHIPPED: PR #558 merged (84ac7b4c), API + web DEPLOYED 2026-11-22; daily alert ON (SHARING_ALERT_ENABLED default true), first run 08:00 Manila. Advisory only.
  - [ ] PHASE 2c follow-up: thresholds (4 places / 24h, >500 km at >900 km/h) are NOT calibrated: prod had 191 usage events in 30 days and no user-day above 1 place (measured 2026-11-22). Re-measure once traffic grows (query in completed-tasks) before tightening; watch the daily email for false positives from mobile-carrier IP geolocation.
  - [ ] PR #554 merged + phase-1 mobile headers -> Android 1.0.4 vC22 (EAS 8fac652a) building to INTERNAL. NEXT: user tests (Plans on iPhone/Android with sub bought elsewhere -> "Your plan is active"), then promote vC22 to production (supersedes vC21 in review). iOS: 1.0.4 (build 39) in review WITHOUT #554/#555 -> after approval bump to 1.0.5 and ship.
  - [ ] 1.0.5 BUILDS CUT 2026-11-22 from main 4dd32f12 (PR #559, carries #554-#558): iOS 1.0.5 build 40 (EAS 2a4030dc, auto-submit -> TestFlight, submission 7729e593) + Android 1.0.5 vC23 (auto-submit -> Play INTERNAL, submission aff9171e). NEXT: device-test vC23 + build 40 (Plans with sub bought elsewhere; Settings > Your devices; two-device "Use it here"), then promote vC23 internal -> production (supersedes vC21/vC22) and submit iOS 1.0.5 for App Review once 1.0.4 is resolved (only one version can be in review). WHEN BOTH ARE LIVE: do PHASE 2a enable below.
  - [ ] 1.0.5 REBUILT 2026-11-22 from main c3ffdc94 (PR #560): iOS build 41 (TestFlight, submission fafd6c96) + Android vC24 (Play internal, submission e19e66bd). These SUPERSEDE build 40 / vC23: promote vC24 (not vC23) and submit iOS build 41. #560 = Samsung device name fix (mobile) + stale past_due backstop (API). API part DEPLOYED 2026-11-22 (api healthy, fix present in dist). Once deployed, programmingfiles5871 (org 0f3d331d) resolves to free: its July Xendit Team row is past_due since 2026-08-14 (the only such row on prod) and was what made both phones say 'Your plan is active'.
  - [x] 2026-11-22: Play 1.0.3 vC21 APPROVED and LIVE on production (8 installs). vC24 (1.0.5) promoted internal -> production, 100% rollout, release notes added, hardware-features warning ignored ('publishing more critical'), SENT FOR REVIEW (managed publishing off -> live on approval).
  - [ ] iOS 1.0.5 (build 41) SUBMITTED FOR APP REVIEW 2026-11-22 7:21 PM, 'Waiting for Review'. 1.0.4 submission was cancelled (Developer Rejected) and the same version record renamed 1.0.4 -> 1.0.5, build 39 swapped for 41, What's New updated; auto-release ON. Watch for the Apple email. When BOTH 1.0.5 releases are live: enable DEVICE_CONCURRENCY_ENABLED (PHASE 2a).
  - [ ] Play Console notice (Nov 5): declare TRADER STATUS by 2027-02-01. Also 'Review changes to Google Play policies' (Nov 4).
  - [x] Apple agreements: Free + Paid Apps Active (Nov 20 2026 - Mar 20 2027), bank + W-9 + DSA active. App Compliance China rows still 'Missing Info' (China removed from availability, not blocking).
