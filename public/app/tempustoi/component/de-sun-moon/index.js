
import Utils from "/lib/Utils.js";

/**
 * De_Sun_Moon is a Web Component that displays a rotating 24-hour sun/moon sky dial
 * above a lower semicircular mask showing the current local date (with year) and
 * live 12-hour time (including seconds).
 *
 * The SVG rotates continuously over a 24-hour cycle based on local time of day:
 * the sun appears at the top near local noon (12:00) and the crescent moon with stars
 * appears at the top near local midnight (00:00).
 *
 * @customElement de-sun-moon
 * @extends HTMLElement
 *
 * @property {number|null} interval_id - Active `setInterval` timer ID driving 1-second updates, or `null` when stopped.
 * @property {SVGSVGElement} sun_moon_elem - Rotating SVG containing the sun and moon illustrations (`cid="sun_moon_elem"`).
 * @property {HTMLDivElement} date_elem - Element displaying the formatted current date (`cid="date_elem"`).
 * @property {HTMLDivElement} time_elem - Element displaying the live 12-hour time with seconds (`cid="time_elem"`).
 *
 * @example
 * <de-sun-moon></de-sun-moon>
 */
class De_Sun_Moon extends HTMLElement
{
  /**
   * Custom element tag name registered via `Utils.Register_Element`.
   * @type {string}
   */
  static tname = "de-sun-moon";

  /**
   * Inline SVG markup depicting the moon/stars (bottom half) and sun (top half)
   * rotated as a single 24-hour celestial dial.
   * @type {string}
   */
  static sun_moon_str = `
<svg
  cid="sun_moon_elem"
  viewBox="0 0 100 100"
  xmlns="http://www.w3.org/2000/svg"
  xmlns:svg="http://www.w3.org/2000/svg"
  fill="#E39828"
>
  <defs
     id="defs2">
    <mask
       id="moon-mask">
      <circle
         cx="50"
         cy="50"
         r="45"
         fill="#ffffff"
         id="circle1" />
      <circle
         cx="65"
         cy="40"
         r="40"
         fill="#000000"
         id="circle2" />
    </mask>
  </defs>
  <g
     id="g3"
     transform="matrix(0.33333333,0,0,0.33333333,33.333333,63.333333)"
     style="stroke-width:1.00082;stroke-dasharray:none">
    <circle
       cx="50"
       cy="50"
       r="45"
       mask="url(#moon-mask)"
       id="circle3"
       style="stroke-width:1.00082;stroke-dasharray:none" />
    <polygon
       points="50,5 63,38 98,38 70,59 78,95 50,75 22,95 30,59 2,38 37,38 "
       id="polygon1"
       transform="matrix(0.17164816,0,0,0.17164816,71.010247,48.53544)"
       style="stroke-width:5.83062;stroke-dasharray:none" />
    <polygon
       points="22,95 30,59 2,38 37,38 50,5 63,38 98,38 70,59 78,95 50,75 "
       id="polygon1-9"
       transform="matrix(0.08447196,0,0,0.08447196,35.790919,37.280458)"
       style="stroke-width:11.8479;stroke-dasharray:none" />
    <polygon
       points="70,59 78,95 50,75 22,95 30,59 2,38 37,38 50,5 63,38 98,38 "
       id="polygon1-9-2"
       transform="matrix(0.08447196,0,0,0.08447196,11.12653,84.204455)"
       style="stroke-width:11.8479;stroke-dasharray:none" />
    <polygon
       points="30,59 2,38 37,38 50,5 63,38 98,38 70,59 78,95 50,75 22,95 "
       id="polygon1-8"
       transform="matrix(0.23747509,0,0,0.23747509,57.938372,10.57949)"
       style="stroke-width:4.2144;stroke-dasharray:none" />
  </g>
  <g
     id="g8"
     transform="matrix(0.25,0,0,0.25,25,-5)">
    <circle
       cx="100"
       cy="100"
       r="30"
       id="circle1-4" />
    <g
       id="rays"
    >
      <polygon
         points="100,20 108,60 92,60 "
         id="polygon1-5" />
      <polygon
         points="100,20 108,60 92,60 "
         transform="rotate(45,100,100)"
         id="polygon2" />
      <polygon
         points="100,20 108,60 92,60 "
         transform="rotate(90,100,100)"
         id="polygon3" />
      <polygon
         points="100,20 108,60 92,60 "
         transform="rotate(135,100,100)"
         id="polygon4" />
      <polygon
         points="100,20 108,60 92,60 "
         transform="rotate(180,100,100)"
         id="polygon5" />
      <polygon
         points="100,20 108,60 92,60 "
         transform="rotate(-135,100,100)"
         id="polygon6" />
      <polygon
         points="100,20 108,60 92,60 "
         transform="rotate(-90,100,100)"
         id="polygon7" />
      <polygon
         points="100,20 108,60 92,60 "
         transform="rotate(-45,100,100)"
         id="polygon8" />
    </g>
  </g>
</svg>
  `;

  /** @type {number|null} */
  interval_id = null;

  /**
   * Initializes the De_Sun_Moon custom element and binds `On_`-prefixed handler methods.
   */
  constructor()
  {
    super();
    Utils.Bind(this, "On_");
  }

  /**
   * Lifecycle hook invoked when the element is inserted into the DOM.
   * Renders the SVG dial and date/time mask, then starts the 1-second update loop.
   */
  connectedCallback()
  {
    this.render();
  }

  /**
   * Lifecycle hook invoked when the element is removed from the DOM.
   * Clears the active update interval to prevent memory leaks.
   */
  disconnectedCallback()
  {
    if (this.interval_id)
    {
      clearInterval(this.interval_id);
      this.interval_id = null;
    }
  }

  /**
   * Starts the 1-second update loop if not already running and performs an immediate update.
   */
  start()
  {
    if (!this.interval_id)
    {
      this.On_Update();
      this.interval_id = setInterval(this.On_Update, Utils.MILLIS_SECOND);
    }
  }

  /**
   * Updates the sun/moon SVG rotation angle for the current time of day and refreshes
   * the date (with weekday, day, short month, and year) and 12-hour time (with seconds).
   */
  On_Update()
  {
    const now = new Date();
    const today_millis = 
      (now.getHours() * Utils.MILLIS_HOUR) + 
      (now.getMinutes() * Utils.MILLIS_MINUTE) + 
      (now.getSeconds() * Utils.MILLIS_SECOND) + 
      now.getMilliseconds();
    
    const deg_value = -(today_millis / Utils.MILLIS_DAY) * 360 + 180;
    this.sun_moon_elem.style.transform = `rotate(${deg_value}deg)`;

    if (this.date_elem)
    {
      this.date_elem.textContent =
        now.toLocaleDateString(undefined, { weekday: "short", day: "numeric", month: "short", year: "numeric" });
      this.date_elem.title =
        now.toLocaleDateString(undefined, { dateStyle: "full" });
    }
    if (this.time_elem)
    {
      this.time_elem.textContent =
        now.toLocaleTimeString(undefined, { hour: "numeric", minute: "2-digit", second: "2-digit", hour12: true });
    }
  }

  /**
   * Renders the celestial SVG and lower `.mask` date/time container into the element,
   * binds `cid` element shortcuts, and starts the live clock interval.
   */
  render()
  {
    const html = `
      ${De_Sun_Moon.sun_moon_str}
      <div class="mask">
        <div cid="date_elem" class="date"></div>
        <div cid="time_elem" class="time"></div>
      </div>
    `;
    const html_elements = Utils.toDocument(html, this);
    this.replaceChildren(html_elements);
    Utils.Set_Id_Shortcuts(this, this, "cid");

    this.start();
  }
}

Utils.Register_Element(De_Sun_Moon);
export default De_Sun_Moon;
