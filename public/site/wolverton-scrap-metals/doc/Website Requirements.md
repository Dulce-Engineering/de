# **Wolverton Scrap Metals — Website Requirements Document**

| Project Parameter | Specification |
| :---- | :---- |
| **Project** | Wolverton Scrap Metals Website |
| **Status** | Draft |
| **Date** | December 28, 2026 |

# **1\. Project Overview & Target Audiences**

The Wolverton Scrap Metals website is designed to serve as an operational filter and digital storefront, reducing routine phone enquiries while capturing high-value trade leads. The site must serve two distinct user profiles:

* **Everyday Walk-in Sellers:** Domestic customers, DIYers, and residential clear-outs seeking to confirm accepted materials, operating hours, yard access rules, and indicative scrap pricing.  
* **Commercial & Industrial Clients:** Tradespeople (tradies), mechanics, demolition contractors, and site managers requiring scheduled bin drops, heavy machinery/hiab clearances, and ongoing business scrap accounts.

# **2\. Core Essentials (Walk-In Experience)**

## **Clear "What We Buy / Don't Buy" Taxonomy**

* **Ferrous Metals:** Prominently list structural steel, light iron, car bodies, and domestic whitegoods.  
* **Non-Ferrous Metals:** Distinct categories for bright copper, copper pipe, brass fittings, lead, aluminium wheels/extrusions, stainless steel, lead-acid batteries, and insulated copper wire (clean vs. unstripped).  
* **Restricted & Prohibited Items:** High-visibility callout panel noting items strictly rejected (gas bottles, pressurized tanks, asbestos, loose tyres, flammable or hazardous liquid containers) to eliminate handling disputes and wasted visits.

## **Daily / Live Price Guide**

* **Indicative Pricing Table:** Structured display of current price ranges per kilogram for core commodities (e.g., Copper Tube, Brass, Lead, Clean Aluminium).  
* **Timestamp & Disclaimers:** Display an automated "Last Updated: \[Date/Time\]" label paired with an explicit legal disclaimer that all final grading and prices are determined at the weighbridge scale.

## **Frictionless Location, Hours & Contact**

* **Header & Hero Utility Bar:** Click-to-call direct phone dialler visible on all viewport sizes.  
* **Operating Hours:** Detailed daily schedule with clear callouts for Saturday operating windows and yard gate closures.  
* **Yard Access:** Physical yard address integrated with a one-tap Google Maps directions trigger for mobile navigation.

## **Payment & ID Compliance**

* **Regulatory Compliance Notice:** Plain-English summary explaining cashless payment mandates (EFT / instant bank transfer) according to statutory scrap metal dealing regulations.  
* **Identity Verification:** Notice emphasizing that a valid government photo ID (Driver License or Passport) is mandatory before weigh-in to prevent turnaround at the scale.

# **3\. Lead Generation (Commercial & Bulk Jobs)**

## **Photo-Upload Quote Form**

* Lightweight input form collecting contact details, load location, estimated tonnage/weight, and preferred pickup date.  
* Multi-file image uploader allowing trade customers to upload photos directly from a smartphone camera or gallery for rapid desktop appraisal.

## **Bin Hire & Pickup Scheduling**

* Dedicated navigation anchor: **Book a Pickup / Order a Bin**.  
* Selection interface for bin variants: 2m³ to 10m³ skip bins, heavy-duty roll-off/hook-lift containers, and dedicated hiab/crane truck requests for loose industrial scrap or plant removal.

## **Dedicated Commercial Services**

* **Vehicle Removals:** Process breakdown for end-of-life vehicle (ELV) collection, title transfer, and tow availability.  
* **Factory & Site Decommissioning:** Information on site clearances, strip-outs, and heavy machinery dismantling.  
* **Tradie Accounts:** Application section outlining payment terms, automated weight tickets via email, and priority drop-off perks for high-volume trade contractors.

# **4\. Technical & Operational Requirements**

## **Mobile-First Performance & UX**

* Ultra-lightweight layout optimized for rapid rendering in low-bandwidth industrial estates or fringe reception areas.  
* Touch-friendly hit targets (minimum 48px) for field use on mobile devices.

## **Streamlined Admin & Price Management**

* Simple configuration system (headless CMS, custom admin screen, or lightweight data sheet) allowing office staff to alter commodity rates, update holiday schedules, or publish adverse weather warnings in under two minutes without developer intervention.

## **Local Search Foundations (SEO)**

* Geo-targeted landing metadata focusing on relevant surrounding suburbs (e.g., *"Scrap Metal Recycling \[Suburb\]"*, *"Cashless Copper Scrap Rates \[City\]"*).  
* Complete `LocalBusiness` and `RecyclingCenter` Schema.org JSON-LD structured markup containing verified operating hours, address, coordinates, and pricing endpoints.  
* Prominent integration linking directly to verified Google Business Profile review submission forms.

## **Compliance, Safety & Environmental Licensing**

* Persistent site footer and About section detailing Environment Agency / EPA licenses, Scrap Metal Dealers registration numbers, and public liability coverage limits (\$20M) to satisfy commercial vendor onboarding criteria.

# **5\. Nice-to-Have Extras**

* **Scrap Preparation Guides:** Visual diagrams demonstrating how to maximize payout tiers (e.g., stripping PVC from copper cable, removing brass taps from copper pipe, separating clean aluminium from iron attachments).  
* **Yard Logistics Walkthrough:** Photo series or short visual guide showing the approach road, weighbridge entry lane, domestic unloading area, and cashier office to streamline yard traffic flow for first-time callers.

# **6\. Open Questions / Items to Confirm with Owner**

* **Accepted Inventory:** Confirm exact sub-grades of scrap accepted (e.g., catalytic converters, electric motors, lithium-ion packs) and review the complete list of prohibited materials.  
* **Fleet Capabilities:** Confirm specific bin sizes, crane reach capacities, and minimum scrap weight thresholds required to justify complimentary commercial bin drops.  
* **Payment Protocols:** Confirm exact payout timelines (same-day OSKO/bank transfer vs. automated cheque/voucher) and local statutory ID collection requirements.  
* **Content & Assets:** Obtain high-resolution yard images, weighbridge photos, accurate site addresses, standard operating hours, and active licensing/insurance certificate copies.

