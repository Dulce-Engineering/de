# **Wolverton Scrap Metals — Sitemap & Homepage Wireframe**

| Document Attribute | Specification |
| :---- | :---- |
| **Project** | Wolverton Scrap Metals Website |
| **Status** | Draft |
| **Date** | December 28, 2026 |

# **1\. Information Architecture & Sitemap**

The top-level structure maintains 5–6 primary destinations to preserve mobile clarity and provide immediate routing for both casual walk-in customers and commercial contractors.

## **Top-Level Hierarchy**

* **/ — Home**  
  * Orientation, live price teaser, immediate call/directions triggers, and primary dual-audience routing.  
* **/prices — Scrap Prices & Accepted Items**  
  * Indicative Daily Price Table (dynamic display with "Last Updated" timestamp and weighbridge scale grade disclaimer).  
  * What We Buy: Systematic ferrous and non-ferrous categorization.  
  * What We Don't Accept: Prominent compliance and safety restrictions list.  
  * Scrap Prep Tips: Guidelines for sorting, stripping wire, and separating clean metals to maximize returns.  
* **/services — Commercial & Bulk Services**  
  * Bin Hire & Pickup Scheduling: Skip bins, roll-off/hook-lift, and hiab crane fleet specs.  
  * Vehicle Removals: End-of-life vehicle (ELV) recovery, documentation, and towing.  
  * Factory & Site Clearances: Commercial strip-outs, demolition salvage, and yard decommission services.  
  * Tradie Accounts: Commercial terms, direct digital weight tickets, and fast-track unloading lane access.  
* **/quote — Photo-Upload Quote / Book a Pickup**  
  * Mobile-optimized form featuring multi-image capture, estimated tonnage/weight inputs, and bin/collection dispatch requests.  
* **/how-it-works — First Visit, Payment & ID**  
  * Step-by-step guide explaining cashless regulatory compliance (EFT/bank transfer), mandatory photo ID requirements, and an annotated yard/weighbridge sequence.  
* **/contact — Location, Hours & Compliance**  
  * Physical yard address, native map navigation integration, operating schedules (weekday and Saturday hours), emergency closure banner system, and EPA/environmental licensing credentials.

*(Note: `/how-it-works` and `/contact` can be consolidated into a single unified `/contact` view if a 4-to-5 page footprint is preferred.)*

# **2\. Mobile-First Homepage Wireframe**

The structural layout below is arranged strictly for high-throughput mobile environments: tap zones are calibrated for one-handed operation, critical operating data is placed above the fold, and the user pathways split immediately beneath the hero block.

| Viewport Section | Component Layout & Content Architecture | Purpose & Interaction Notes |
| :---- | :---- | :---- |
| **01\. Top Utility Bar** | `[ (i) Open Today: 7:00am – 4:30pm (Sat 8am–12pm) ]`  `[ Call Now ]` | Sticky utility header; persistent contact target and immediate operational status. |
| **02\. Primary Header** | `[ Wolverton Scrap Metals Logo ]`  `Navigation: Prices | Services | Visit | [Get Quote]` | Minimal header; collapses to streamlined hamburger navigation below 768px. |
| **03\. Operational Alert** | `[NOTICE BANNER: Holiday Hours / Closed due to heavy rain]` | CMS-triggered alert component; collapses completely when status is nominal. |
| **04\. Hero Section** | **H1: Fast, Fair Scrap Metal Recycling in \[Suburb/Area\]**  Sub: Top indicative rates for walk-ins, tradies & bulk pickups.  `[ Primary CTA: Check Today's Prices ]` `[ Secondary CTA: Get a Quote ]`  *Quick Strip: Directions \| Bring Photo ID \| Fast EFT* | Core value proposition; dual immediate CTAs and a 3-point compliance reminder ribbon. |
| **05\. Dual Audience Split** | **FOR WALK-IN SELLERS**  Drop off copper, brass, aluminium, batteries & cars.  `-> See What We Buy`  **FOR TRADIES & COMMERCIAL**  Skip bins, hiab pickups, site clearances & accounts.  `-> Book a Pickup / Bin` | Bifurcated card layout directing traffic based on vehicle type and scale of material. |
| **06\. Indicative Price Snapshot** | **Today's Top Rates (\$/kg)** — *Last updated: \[Date/Time\]*  • Bright Copper: \$X.XX/kg  • Copper Tube: \$X.XX/kg  • Brass: \$X.XX/kg  • Clean Aluminium: \$X.XX/kg  • Batteries: \$X.XX/kg  *Final grades & weights determined at the weighbridge scale.*  `[ View Full Price List & Prep Tips -> ]` | Dynamic rate table showing high-volume benchmarks; emphasizes weighbridge verification. |
| **07\. Acceptance Filter** | **WE BUY**  • Ferrous: steel, iron, cars  • Non-Ferrous: copper, brass, aluminium, stainless, wire  **WE DO NOT ACCEPT**  • Gas bottles / pressurized vessels  • Asbestos & hazardous liquids  • Loose tyres | Two-column safety filter preventing unprocessable or dangerous yard deliveries. |
| **08\. Photo-Upload Quote** | **Not sure what your load is worth?**  Snap a photo & get a quick estimate before driving in.  `[ Upload Photos ]` `[ Est. Weight ]` `[ Phone ]`  `[ Send Request ]` | Frictionless lead capture engine utilizing device native camera interfaces. |
| **09\. Trust & Operations** | • Mini photo strip: Entrance gate \| Weighbridge \| Unloading bay  • Google Reviews badge ("4.X Stars on Google")  • Compliance badges: EPA Licensed \| Registered Dealer \| Insured | Demystifies yard navigation for first-time visitors; establishes regulatory standing. |
| **10\. Global Footer** | Address \+ Map Link \| Opening Hours (incl. Sat) \| Phone/Email  Quick Links: Prices, Services, Quote, Payment & ID FAQ  Licensing / Public Liability Info \| © Wolverton Scrap Metals | Comprehensive legal, licensing, operational, and utility link matrix. |

# **3\. Engineering & Implementation Notes**

* **Field Usability & Performance:** The top utility bar, hero block, and daily price snapshot must render without blocking scripts or heavy dependencies to guarantee sub-second execution on cellular connections in industrial parks.  
* **Streamlined Admin Architecture:** The Notice Banner and Live Price Snapshot should consume a single lightweight JSON payload or headless CMS endpoint, enabling yard managers to update operational status and rates within 60 seconds from any mobile device.  
* **Touch Target Standards:** Primary action triggers (`Call Now`, `Directions`, `Get a Quote`) must render with a minimum target height of 48px and full-width block alignment across mobile viewports to prevent mis-taps.

