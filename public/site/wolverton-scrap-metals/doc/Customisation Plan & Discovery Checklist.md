# **Wolverton Scrap Metals — Customisation Plan & Discovery Checklist**

| Document Attribute | Specification |
| :---- | :---- |
| **Project** | Wolverton Scrap Metals Website |
| **Status** | Pre-Filled from Google Maps & Public Directories — Ready for Client Walkthrough |
| **Date** | December 29, 2026 |
| **Google Maps Listing** | <https://maps.app.goo.gl/GyLJdx9XEV71dNBn9> |
| **Working Prototype** | `public/site/wolverton-scrap-metals/` |

---

# **1. Google Maps & Public Directory Audit Summary**

The following facts were extracted directly from the live Google Maps listing (29 Dec 2026) and Australian business directories (*Planet Ark RecyclingNearYou*, Yellow Pages, White Pages, LocalSearch):

| Field | Extracted Value | Source & Verification Status |
| :--- | :--- | :--- |
| **Business Name** | Wolverton Scrap Metals | Verified (Google Maps) |
| **Primary Category** | Scrap metal dealer | Verified (Google Maps — no secondary categories) |
| **Street Address** | `58 Smidmore St, Marrickville NSW 2204` | Verified (Google Maps) |
| **Exact Coordinates** | `-33.9079002, 151.1740063` (`35RF+RJ Marrickville`) | Verified (Google Maps) |
| **Landmark Context** | Opposite Marrickville Metro, next to Return & Earn Depot (`54 Smidmore St`), off Edinburgh Rd / Bedwin Rd near St Peters & Newtown | Verified (Google Maps / Street View Oct 2026) |
| **Phone** | `(02) 9519 7269` | Verified (Google Maps) |
| **Website Listed on GBP** | **None** (`"Add website"` prompt shown) | Verified (Google Maps — immediate launch win) |
| **Email** | `Wolvertonscrap@hotmail.com` | Directory (*RecyclingNearYou* — confirm & propose domain email) |
| **ABN** | `55 001 682 355` | Directory (*Yellow Pages* — confirm still current) |
| **Google Rating** | **4.9★ (14 reviews)** — 13× 5-star, 1× 4-star | Verified (Google Maps) |
| **Review Highlight Chips** | `"friendly staff"` (6), `"prompt payment"` (2) | Verified (Google Maps) |
| **Current Hours (GBP)** | Listed `Closed` Mon–Sun during Christmas/NY week (Thu/Fri flagged `Holiday hours`) | Verified (Google Maps — confirm standard trading hours) |
| **Directory Regular Hours** | Mon–Fri `8:00am – 4:00pm`, Sat `8:00am – 12:00pm` (call ahead), Sun `Closed` | Directories (*ScrapForum / Yellow Pages* — confirm with owner) |
| **Accessibility** | Wheelchair-accessible car park & wheelchair-accessible entrance | Verified (Google Maps "About" tab) |
| **GBP Gallery Photos** | **Only 1 image** (Oct 2026 Google Street View) — zero business photos | Verified (Google Maps — huge GBP quick win) |
| **Yard Frontage Cues** | Raw weathered corrugated galvanized steel gate with hand-painted block lettering `"SCRAP METALS"`, yellow 24hr CCTV sign, white cab-over truck & blue/yellow drums inside. Zero corporate branding. | Verified (Street View Oct 2026) |

### **Key Insights from the 14 Customer Reviews**
* **Payment:** Strictly **cashless EFT into a bank account** (no cash) — multiple reviewers specifically praise **prompt, on-time payment at end of day**.
* **Customer Experience:** Repeatedly praised for **friendly, helpful staff**, **easy parking**, **straightforward unloading with staff assistance**, and **competitive/fair prices**.
* **Local Positioning:** Valued as one of the very few remaining convenient Inner West Sydney scrap metal yards (used by Marrickville & Newtown renovators and locals).
* **Service Scope Alert:** *RecyclingNearYou* lists the yard as **drop-off only (no pick-up service available)** and lists **empty/safe gas bottles & chemical drums** as accepted — both must be confirmed in Phase 1 before finalizing `/services` and `/prices`.

---

# **2. Customisation & Finalisation Plan**

Because Wolverton Scrap Metals has no existing brand guide, website, or uploaded Google Business photos, customisation follows a **Scope → Content → Styling → Backend** sequence.

## **Phase 1: Page Scope & Feature Decisions**
* **Goal:** Agree on the exact site footprint and features using the live V1 mobile prototype (already updated with Marrickville details).
* **Method:** Walk the client through all 6 V1 pages on a smartphone and mark sections **Keep**, **Merge**, or **Drop** — specifically deciding whether `/services` (bins/pickups) stays or becomes a "Commercial & Bulk Drop-Offs" section.
* **Parallel Kickoff:** Register domain name (e.g. `wolvertonscrap.com.au`), set up business email, and verify owner access to the Google Business Profile so we can add the new website URL, upload yard photos, and fix post-holiday hours.
* **Exit Gate:** Signed-off page list, pricing display strategy (published ranges vs. call/photo-for-rate), and lead-capture destination.

## **Phase 2: Real Content & Yard Assets**
* **Goal:** Confirm regular hours, accepted/prohibited rules, compliance licence numbers, and capture real yard photos (which will also upgrade the Google Maps listing from 1 Street View image!).
* **Method:** Run a 30-minute Q&A covering only the remaining unchecked items in the Discovery Checklist below, and take 8–10 crisp smartphone photos on site at 58 Smidmore St.
* **Technical Output:** Finalise `data/cms-data.json` with verified rates, hours, compliance IDs, and real photos.
* **Exit Gate:** Client sign-off on all operational facts, disclaimers, and imagery.

## **Phase 3: Lightweight Branding & Visual Styling**
* **Goal:** Build a clean, authentic Inner West industrial look that honours the yard's practical reputation (weathered galvanized steel, bold stenciled typography, high outdoor readability).
* **Method:**
  1. Demo **2–3 live CSS theme palettes** directly on the populated homepage via `style/site.css` custom properties.
  2. Deliver a **Mini Brand Kit**: crisp vector SVG logo (usable on site, EFT dockets, gate signage, and GBP profile), locked 3–4 colour palette, and ≥ 48px mobile tap targets.
* **Exit Gate:** Approved logo, palette, and final responsive styling.

## **Phase 4: Backend Integration (`RPC_Buddy` + CMS) & Launch**
* **Goal:** Replace mocked frontend services with live admin controls, quote notifications, and verified local SEO.
* **Technical Work:**
  * Connect `lib/Cms_Service.js` to a lightweight mobile-friendly CMS / admin screen so staff can update daily rates and holiday closure banners (like the current Christmas/New Year closure!) in under 2 minutes.
  * Connect `lib/Quote_Service.js` to live `RPC_Buddy` endpoints with image storage and email/SMS notifications to the yard desk.
  * Publish the live website URL on Google Business Profile, upload the new yard photos to GBP, verify `LocalBusiness`/`RecyclingCenter` JSON-LD, and run Playwright E2E tests.
* **Exit Gate:** Production deployment, GBP updated, live end-to-end form test, and staff handover.

---

# **3. Client Discovery & Sign-Off Checklist**

Items marked `[x]` are already confirmed from Google Maps; items marked `[ ]` still need owner confirmation during the walkthrough.

---

## **A. Domain, Email & Google Business Profile**

* [x] **Google Business Profile Exists:** Confirmed at <https://maps.app.goo.gl/GyLJdx9XEV71dNBn9> (`4.9★`, `14` reviews, no website linked yet).
* [ ] **GBP Owner Access:** Confirm who holds the Google login for the listing (needed to link website, add photos, and update holiday hours).
* [ ] **Domain Name:** Confirm whether a domain is already owned or needs to be registered (e.g. `wolvertonscrap.com.au`).
  * *Chosen domain / registrar:* `___________________________`
* [ ] **Business Email:** Currently listed as `Wolvertonscrap@hotmail.com`. Keep or migrate to domain email (e.g., `yard@wolvertonscrap.com.au`)?
  * *Enquiry / Quote recipient email:* `___________________________`

---

## **B. Phase 1 — Page Scope & Feature Sign-Off**

### **1. Page Footprint**
Mark each V1 page as **Keep**, **Merge**, or **Drop**:

| V1 Page | Purpose | Decision | Notes / Changes |
| :--- | :--- | :--- | :--- |
| `/` (`index.html`) | Homepage, Marrickville hero, 4.9★ reviews, price teaser, quick quote | `[ ] Keep` | |
| `/prices` (`prices.html`) | Daily rates, accepted/prohibited list, prep tips | `[ ] Keep` `[ ] Simplify` | |
| `/services` (`services.html`) | Skip bins, hiab pickups, ELV cars, tradie accounts *(verify if drop-off only!)* | `[ ] Keep` `[ ] Trim to Drop-Off` `[ ] Drop` | *RecyclingNearYou lists drop-off only* |
| `/quote` (`quote.html`) | Full photo-upload quote & enquiry form | `[ ] Keep` `[ ] Merge to Home` | |
| `/how-it-works` (`how-it-works.html`) | NSW cashless EFT, photo ID, Smidmore St yard walkthrough, FAQ | `[ ] Keep` `[ ] Merge into Contact` | |
| `/contact` (`contact.html`) | 58 Smidmore St map, hours, holiday banner, compliance | `[ ] Keep` | |

### **2. High-Impact Feature Decisions**
* [ ] **Daily Scrap Prices Display:**
  * `[ ]` Publish indicative `$/kg` & `$/tonne` ranges with timestamp & weighbridge disclaimer
  * `[ ]` Publish materials list only ("Call `(02) 9519 7269` or send a load photo for today's rate")
* [ ] **Operational Alert Banner:** Confirm client wants a mobile toggle for holiday closures (e.g. Christmas/NY break) & weather notices.
* [ ] **Pickups & Bin Hire:** Does the business currently offer (or want to offer) skip bins, Hiab crane pickups, or tow removals, or is it **strictly drop-off at 58 Smidmore St**?
  * `[ ]` Strictly drop-off only (residential + commercial)
  * `[ ]` Drop-off + selected commercial pickups/bins (specify): `___________________________`
* [ ] **Lead Notification Channel:** Where should photo-upload quotes go?
  * `[ ]` Email (`Wolvertonscrap@hotmail.com` or new domain email)
  * `[ ]` SMS / WhatsApp to owner mobile
  * `[ ]` Simple admin queue

---

## **C. Phase 2 — Operational Facts, Inventory & Compliance**

### **1. Location, Contact & Hours**
* [x] **Trading Name:** `Wolverton Scrap Metals`
* [x] **Physical Yard Address:** `58 Smidmore St, Marrickville NSW 2204` (`35RF+RJ Marrickville`, `-33.9079002, 151.1740063`)
* [x] **Accessibility:** Wheelchair-accessible car park & wheelchair-accessible entrance
* [x] **Yard Phone:** `(02) 9519 7269`
* [ ] **Separate Mobile / Commercial Phone (if any):** `___________________________`
* [ ] **Confirm Standard Operating Hours** *(directories show Mon–Fri 8am–4pm, Sat 8am–12pm; GBP currently shows Holiday Closed)*:
  * Monday – Friday: `___________________________`
  * Saturday: `___________________________`
  * Sunday / Public Holidays: `___________________________`
  * Gate / last load cut-off time: `___________________________`
* [ ] **Confirm Target Local SEO Suburbs:** Marrickville, Newtown, St Peters, Sydenham, Enmore, Alexandria, Tempe, Stanmore, Petersham — *any others?* `___________________________`

### **2. Accepted Inventory & Prohibited Items**
* [ ] **Confirm Ferrous Grades:** Structural steel, light iron, corrugated iron, whitegoods (degassed only?), cars & car parts.
* [ ] **Confirm Non-Ferrous Grades:** Bright copper, #1/#2 copper pipe, electrical cables (clean vs. unstripped), brass, aluminium scrap/extrusions/cans/wheels, stainless 304/316, lead, lead-acid batteries.
* [ ] **Resolve Gas Bottles & Chemical Drums Policy:** *RecyclingNearYou* lists empty/safe gas bottles and chemical drums as accepted — confirm exact yard rule (strictly rejected vs. accepted only if purged/valves removed): `___________________________`
* [ ] **Confirm Special / Edge-Case Items:**
  * Catalytic converters: `[ ] Accepted` `[ ] Not accepted`
  * Electric motors / transformers: `[ ] Accepted` `[ ] Not accepted`
  * Fridges / AC units: `[ ] Degassed only` `[ ] Not accepted`
  * Lithium-ion batteries / e-waste: `[ ] Accepted` `[ ] Not accepted`

### **3. Payment, ID & Statutory Licensing**
* [x] **Cashless EFT Policy:** Confirmed by customer reviews — strictly EFT into bank account (no cash), paid on time at end of day.
* [ ] **Confirm Exact EFT Timing:** End-of-day batch EFT vs. instant OSKO transfer? `___________________________`
* [ ] **Confirm NSW Photo ID Rules:** Driver Licence / NSW Photo Card / Passport required before weigh-in; any extra paperwork for complete cars?
* [ ] **Confirm Compliance Credentials:**
  * ABN *(Yellow Pages shows `55 001 682 355` — confirm current)*: `___________________________`
  * NSW EPA Licence # (if applicable): `___________________________`
  * NSW Scrap Metal Dealer Registration #: `___________________________`
  * Public Liability Coverage Limit (e.g., $20M): `___________________________`
  * Trade-Certified Scale / Weighbridge Details: `___________________________`

---

## **D. Phase 2 — On-Site Yard Photo Shot List (Website + GBP Upgrade)**

Because the Google Maps listing currently has **only 1 Street View photo**, capturing 8–10 clean daylight smartphone photos at **58 Smidmore St** will upgrade both the new website and Google Maps simultaneously:

* [ ] **Street Frontage & Entry:** Wide shot of `58 Smidmore St` showing easy driveway access and landmark proximity to Marrickville Metro / `54 Smidmore St`.
* [ ] **Parking & Unloading Apron:** Clean shot showing easy parking for cars, utes, and commercial vans.
* [ ] **Scales / Weighbridge Area:** Digital scale readout / weighing platform.
* [ ] **Non-Ferrous Sorting Bay:** Clean copper, brass, aluminium, and battery bins.
* [ ] **Ferrous / Heavy Scrap Area:** Tidy wide shot of steel unloading bay.
* [ ] **Office / Cashier Window:** Friendly checkout desk where ID & EFT details are taken.
* [ ] **Material Prep Close-Ups (optional):** Stripped bright copper vs. PVC cable; clean brass vs. copper pipe.
* [ ] **Yard Truck / Bins (if commercial pickups apply):** Clear shot of vehicles/bins.

---

## **E. Phase 3 — Visual Identity & Style Preferences**

*Street View confirms raw weathered galvanized corrugated fencing with dark hand-painted `"SCRAP METALS"` lettering and zero existing corporate colours.*

* [ ] **Preferred Visual Direction (choose 1–2 to preview live on populated homepage):**
  * `[ ]` **Industrial Charcoal & Copper/Amber** *(Current V1 — galvanized steel + bright copper vibe)*
  * `[ ]` **Heavy Steel Navy & Safety Yellow** *(Classic industrial / transport feel)*
  * `[ ]` **Dark Slate & Recycling Green** *(Eco-recycling emphasis)*
  * `[ ]` **Other preference:** `___________________________`
* [ ] **Logo Direction:**
  * `[ ]` Clean geometric emblem + bold stencil/industrial wordmark (works on site, dockets, signage & GBP)
  * `[ ]` Text-only industrial wordmark
* [ ] **Tone of Voice:**
  * `[ ]` Friendly, straightforward Inner West local & tradie tone *(matches existing 4.9★ Google reviews)*
  * `[ ]` Formal commercial / Tier-1 contractor tone

---

## **F. Phase 4 — Backend (`RPC_Buddy` + CMS) & Sign-Off Tracker**

### **Admin & Maintenance Workflow**
* [ ] **Who will update daily prices & holiday closure banners?** `___________________________`
* [ ] **Update frequency:** `[ ] Daily` `[ ] Weekly` `[ ] Holiday/ad-hoc only`
* [ ] **Preferred update device:** `[ ] Mobile phone` `[ ] Office desktop` `[ ] Both`

### **Phase Sign-Off Log**

| Phase | Deliverable | Owner | Client Sign-Off | Date |
| :--- | :--- | :--- | :---: | :---: |
| **Phase 1** | Page footprint, pricing model & drop-off vs. pickup scope | Dev + Client | `[ ]` | `____/____/____` |
| **Phase 2** | Verified `cms-data.json`, copy approval & Smidmore St photos | Dev + Client | `[ ]` | `____/____/____` |
| **Phase 3** | Mini Brand Kit (logo, palette) & styled pages | Dev + Client | `[ ]` | `____/____/____` |
| **Phase 4** | Live CMS + `RPC_Buddy` backend, GBP update & launch QA | Dev + Client | `[ ]` | `____/____/____` |
