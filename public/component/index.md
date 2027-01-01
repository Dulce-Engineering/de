# Web Components Directory

This directory contains reusable, frameworkless custom Web Components built with native JavaScript (ES Modules), HTML5, and CSS for the Dulce Engineering platform.

It includes general-purpose components residing directly in `public/component/`, as well as reusable, domain-agnostic components originating from application directories (prefixed with their application name, e.g. `jopr/de-edit-text`).

---

## Component Index

| Component | Class Name | Tag Name | Documentation | Description |
|---|---|---|---|---|
| [de-anim-fireworks](./de-anim-fireworks) | `DeAnimFireworks` | `<de-anim-fireworks>` | [readme.md](./de-anim-fireworks/readme.md) | Transparent, click-through canvas overlay component rendering celebratory multi-style fireworks over a page or container. |
| [de-anim-storm](./de-anim-storm) | `DeAnimStorm` | `<de-anim-storm>` | [readme.md](./de-anim-storm/readme.md) | Click-through canvas overlay component rendering a vicious storm with rolling clouds, driving wind and rain, forked lightning, and synthesized thunder. |
| [de-btn-check](./de-btn-check) | `DeBtnCheck` | `<de-btn-check>` | [readme.md](./de-btn-check/readme.md) | Toggleable icon check-button switching between unchecked and checked SVG states with `aria-pressed`, tooltips, and `change` events. |
| [DeCarousel](./DeCarousel) | `DeCarousel` | `<de-carousel>` | *None* | Modal dialog carousel that cycles through slotted elements with Next and Close navigation controls. |
| [de-component](./de-component) | `DeComponent` | `<de-component>` | [readme.md](./de-component/readme.md) | Component scaffold and template implementing standard lifecycle hooks, property caching, and event binding patterns with an external `layout.html`. |
| [de-component-inline](./de-component-inline) | `DeComponent` | `<de-component>` | [readme.md](./de-component-inline/readme.md) | Component scaffold and template implementing standard lifecycle hooks, property caching, and event binding patterns with an inline `Layout_HTML()` method. |
| [DeDial](./DeDial) | `DeDial`, `DeClock`, `DeTimer`, `DeTimerCompact`, `DeGauge`, `DeCounter`, `DeDialMarks`, `DeClockDial`, `DeActionBtn` | `<de-dial>`, `<de-clock>`, `<de-timer>`, `<de-timer-compact>`, `<de-gauge>`, `<de-counter>`, `<de-dialmarks>`, `<de-clock-dial>`, `<de-action-btn>` | *None* | Radial gauges, analog/digital clocks, timers, and counter dials with customizable tick marks, animations, and controls. |
| [DeDialogAlert](./DeDialogAlert) | `DeDialogAlert` | `<de-dialog-alert>` | *None* | Modal alert dialog with customizable header, body content, and OK confirmation button. |
| [DeDialogConfirm](./DeDialogConfirm) | `DeDialogConfirm` | `<de-dialog-confirm>` | *None* | Asynchronous confirmation modal dialog with OK/Cancel actions, returning a Promise resolving to a boolean result. |
| [DeDialogForm](./DeDialogForm) | `DeDialogForm` | `<de-dialog-form>` | [readme.md](./DeDialogForm/readme.md) | Modal dialog form that automatically binds object fields to form inputs by `name` attribute and manages async submission. |
| [DeDialogLogin](./DeDialogLogin) | `DeDialogLogin`, `DeDialogNewAccount`, `DeDialogNewCharityAccount`, `DeDialogRecoverAccount` | `<de-dialog-login>`, `<de-dialog-new-account>`, `<de-dialog-new-charity-account>`, `<de-dialog-recover-account>` | *None* | Modal authentication dialogs for user login, account registration, and credential recovery. |
| [DeDivider](./DeDivider) | `DeDivider` | `<de-divider>` | [README.md](./DeDivider/README.md) | Ornamental SVG divider component that fetches and renders decorative graphic dividers based on `div-type`. |
| [DeFilter](./DeFilter) | `DeFilter` | `<de-filter>` | [readme.md](./DeFilter/readme.md) | Interactive data filter bar supporting text, select, numeric, and date/time criteria with collapsible views and filter chips. |
| [DeFooter](./DeFooter) | `DeFooter` | `<de-footer>` | *None* | Global application footer displaying corporate branding, copyright information, and a contact modal trigger. |
| [DeForm](./DeForm) | `DeForm` | `<de-form>` | [readme.md](./DeForm/readme.md) | Form container offering automated two-way data binding between object properties and nested inputs matching `name` attributes. |
| [DeHeader](./DeHeader) | `DeHeader` | `<de-header>` | *None* | Responsive application header with an animated SVG morphing overlay navigation menu toggled via hamburger button. |
| [DeImage](./DeImage) | `DeImage` | `<de-image>` | [readme.md](./DeImage/readme.md) | Image wrapper component providing a reactive `.value` property for getting and setting image `src` URLs. |
| [DeInputImage](./DeInputImage) | `DeInputImage` | `<de-input-image>` | *None* | Image file upload component providing instant local previews via `FileReader` and exposing the raw `File` and data URL. |
| [de-input-int](./de-input-int) | `DeInputInt` | `<de-input-int>` | [readme.md](./de-input-int/readme.md) | Positive/non-negative integer input combining a native `<input type="number">` with `+1`, `+2`, `+5`, `+10`, `+20`, `+50` quick-add buttons, a reset-to-`0` button, and `null` support. |
| [DeInputList](./DeInputList) | `DeInputList` | `<de-input-list>` | [readme.md](./DeInputList/readme.md) | Dynamic list manager that maintains an array of items and renders each item using an internal template and render events. |
| [DeInputPassword](./DeInputPassword) | `DeInputPassword` | `<de-input-password>` | *None* | Password input control with an interactive toggle button to switch between hidden and plain text visibility. |
| [DeInputPdf](./DeInputPdf) | `DeInputPdf` | `<de-input-pdf>` | *None* | File input control restricted to selecting and validating PDF documents (`application/pdf`). |
| [de-input-period](./de-input-period) | `DeInputPeriod` | `<de-input-period>` | [readme.md](./de-input-period/readme.md) | Duration input displaying a read-only period summary with an edit button opening a modal dialog of four `<de-input-int>` controls (Days, Hours, Minutes, Seconds) with vertical quick-add buttons. |
| [DeInputRefNo](./DeInputRefNo) | `DeInputRefNo` | `<de-input-refno>` | *None* | Reference number input field that strictly restricts and sanitizes input to numeric digits only. |
| [de-input-repeat](./de-input-repeat) | `DeInputRepeat` | `<de-input-repeat>` | [readme.md](./de-input-repeat/readme.md) | Recurrence scheduler component for configuring event repeat rules across daily, weekly, monthly, and yearly intervals. |
| [DeInputTree](./DeInputTree) | `DeInputTree` | `<de-input-tree>` | *None* | Hierarchical tree input control rendering nested items with checkboxes for multiple selection. |
| [DeIntersection](./DeIntersection) | `DeIntersection` | `<de-intersection>` | [readme.md](./DeIntersection/readme.md) | Viewport observer wrapping `IntersectionObserver` to toggle CSS classes on target elements as they scroll into view. |
| [DeLineChart](./DeLineChart) | `DeLineChart` | `<de-line-chart>` | [readme.md](./DeLineChart/readme.md) | Interactive SVG chart supporting smooth curves, straight lines, vertical bar/column charts, horizontal time-span charts, multi-series data, optional ticks/gridlines, date formatting, highlight ranges, and click selection. |
| [DeLink](./DeLink) | `DeLink` | `<de-link>` | [readme.md](./DeLink/readme.md) | Hyperlink component wrapping an anchor (`<a>`) tag targeting a new tab (`target="_blank"`) with dynamic `.value` binding. |
| [DeRange](./DeRange) | `DeRange` | `<de-range>` | [readme.md](./DeRange/readme.md) | Range slider combining a native `<input type="range">` with a synchronized real-time numeric and percentage display. |
| [DeSelectImg](./DeSelectImg) | `DeSelectImg` | `<de-select-img>` | *None* | Image dropdown component displaying the currently selected image and expanding an options picker to select another. |
| [DeSelectTree](./DeSelectTree) | `DeSelectTree` | `<de-select-tree>` | *None* | Form-associated hierarchical tree select dropdown with selection chips, clear action, and tree picker. |
| [DeSort](./DeSort) | `DeSort` | `<de-sort>` | *None* | Multi-criteria sorting builder allowing users to add, order, toggle direction (asc/desc), and remove sort rules. |
| [DeTable](./DeTable) | `DeTable` | `<de-table>` | [README.md](./DeTable/README.md) | Data table component that automatically maps array records to columns with customizable cell rendering and column headers. |
| [de-text](./de-text) | `DeText` | `<de-text>` | [readme.md](./de-text/readme.md) | Lightweight reactive text display component that updates its inner text dynamically via the `.value` property. |
| [DeTextAnims](./DeTextAnims) | `DeTextReveal`, `DeTextSnake`, `DeTextTypewriter` | `<de-text-reveal>`, `<de-text-snake>`, `<de-text-typewriter>` | [readme.md](./DeTextAnims/de-text-typewriter/readme.md) | Text animation suite providing cursor mask reveal (`de-text-reveal`), curved SVG path text motion (`de-text-snake`), and multi-line typewriter effects with optional sound (`de-text-typewriter`). |
| [DeTextEffect](./DeTextEffect) | `DeTextEffect` | `<de-text-effect>` | [README.md](./DeTextEffect/README.md) | SVG text distortion component rendering typography along curved paths with gradient fills and variable font scaling. |
| [de-toolbar-menu](./de-toolbar-menu) | `DeToolbarMenu`, `DeToolbarBtn` | `<de-toolbar-menu>`, `<de-toolbar-btn>` | [readme.md](./de-toolbar-menu/readme.md) | Configurable action toolbar and popover menu rendering standard icon action buttons and custom `<de-toolbar-btn>` items in inline or compact popover layout. |
| [DeTree](./DeTree) | `DeInputTree` | `<de-tree>` | *None* | Hierarchical tree view widget for displaying and navigating nested folder/item structures. |
| [DeViewport](./DeViewport) | `De_Viewport` | `<de-viewport>` | [readme.md](./DeViewport/readme.md) | Canvas-based 2D graphic viewport supporting pan, zoom, marquee selection, and grid navigation with mouse and touch input. |
| [jopr/de-clock-2](../app/jopr/component/de-clock-2) | `DeClock2` | `<de-clock-2>` | [readme.md](../app/jopr/component/de-clock-2/readme.md) | Multi-dial clock combining circular dials for seconds, minutes, and hours with localized textual date and time readouts. |
| [jopr/de-edit-text](../app/jopr/component/de-edit-text) | `DeEditText` | `<de-edit-text>` | [readme.md](../app/jopr/component/de-edit-text/readme.md) | Inline editable text component with an edit button opening a popover dialog with original text reference and input controls. |
| [jopr/de-field](../app/jopr/component/de-field) | `DeField` | `<de-field>` | [README.md](../app/jopr/component/de-field/README.md) | Form/detail field element (`<dt>` / `<dd>`) with automatic visibility management and optional hyperlink rendering. |
| [jopr/de-filter](../app/jopr/component/de-filter) | `DeFilter` | `<de-filter>` | [readme.md](../app/jopr/component/de-filter/readme.md) | Interactive filter management component with active filter summary chips, modal filter dialog, and IndexedDB persistence. |
| [jopr/de-info](../app/jopr/component/de-info) | `DeInfo` | `<de-info>` | [readme.md](../app/jopr/component/de-info/readme.md) | Sequential message queue progress modal displaying animated status notifications and processing updates. |
| [jopr/de-search-multi-select](../app/jopr/component/de-search-multi-select) | `DeSearchMultiSelect` | `<de-search-multi-select>` | [readme.md](../app/jopr/component/de-search-multi-select/readme.md) | Searchable combobox dropdown with multi-selection support, rendered entries list, and per-item edit/delete action toolbars. |
| [jopr/de-search-select](../app/jopr/component/de-search-select) | `DeSearchSelect` | `<de-search-select>` | [readme.md](../app/jopr/component/de-search-select/readme.md) | Single-select auto-complete combobox dropdown with live search filtering, clear option, and add new item action. |

---

## Component Details

### de-anim-fireworks
- **Class Name**: `DeAnimFireworks`
- **Tag Name**: `<de-anim-fireworks>`
- **Directory**: `public/component/de-anim-fireworks`
- **Documentation**: [readme.md](./de-anim-fireworks/readme.md)
- **Description**: Transparent, non-blocking canvas overlay Web Component that renders celebratory fireworks in multiple styles (`chrysanthemum`, `ring`, `willow`, `starburst`, `peony`) with configurable duration, intensity, color palette, and optional Web Audio sound effects.

### de-anim-storm
- **Class Name**: `DeAnimStorm`
- **Tag Name**: `<de-anim-storm>`
- **Directory**: `public/component/de-anim-storm`
- **Documentation**: [readme.md](./de-anim-storm/readme.md)
- **Description**: Click-through canvas overlay Web Component rendering a vicious storm with rolling illuminated storm clouds, surging wind gusts and air ribbons, multi-depth driving rain with splashes, forked lightning bolts with sheet flashes, and optional procedural Web Audio rain, howling wind, and rolling thunder.

### de-btn-check
- **Class Name**: `DeBtnCheck`
- **Tag Name**: `<de-btn-check>`
- **Directory**: `public/component/de-btn-check`
- **Documentation**: [readme.md](./de-btn-check/readme.md)
- **Description**: Toggleable checkbox icon button Web Component switching between unchecked and checked SVG icons (`/images/checkbox-unchecked.svg` and `/images/checkbox-checked.svg`), updating `title`, `alt`, `aria-pressed`, and `.checked` state, and dispatching a bubbling `change` event.

### DeCarousel
- **Class Name**: `DeCarousel`
- **Tag Name**: `<de-carousel>`
- **Directory**: `public/component/DeCarousel`
- **Documentation**: *None*
- **Description**: Modal dialog carousel component based on `<dialog>`. Cycles sequentially through slotted items (`slot="items"`) using Next and Close buttons.

### de-component
- **Class Name**: `DeComponent`
- **Tag Name**: `<de-component>`
- **Directory**: `public/component/de-component`
- **Documentation**: [readme.md](./de-component/readme.md)
- **Description**: Starter template and scaffold for creating Dulce Engineering custom Web Components with an external `layout.html`. Implements standard lifecycle hooks (`connectedCallback`, `attributeChangedCallback`), pending value caching prior to rendering, and event binding conventions.

### de-component-inline
- **Class Name**: `DeComponent`
- **Tag Name**: `<de-component>`
- **Directory**: `public/component/de-component-inline`
- **Documentation**: [readme.md](./de-component-inline/readme.md)
- **Description**: Starter template and scaffold for creating Dulce Engineering custom Web Components with an inline `Layout_HTML()` method instead of a separate `layout.html` file. Implements standard lifecycle hooks (`connectedCallback`, `attributeChangedCallback`), pending value caching prior to rendering, and event binding conventions.

### DeDial
- **Class Name**: `DeDial` (with `DeClock`, `DeTimer`, `DeTimerCompact`, `DeGauge`, `DeCounter`, `DeDialMarks`, `DeClockDial`, `DeActionBtn`)
- **Tag Name**: `<de-dial>`, `<de-clock>`, `<de-timer>`, `<de-timer-compact>`, `<de-gauge>`, `<de-counter>`, `<de-dialmarks>`, `<de-clock-dial>`, `<de-action-btn>`
- **Directory**: `public/component/DeDial`
- **Documentation**: *None* (HTML interactive documentation and samples available in component directory)
- **Description**: Comprehensive circular instrumentation library providing radial dials, analog and digital clocks, countdown/elapsed timers, gauges, and animated counters with customizable scale marks, themes, and interactive buttons.

### DeDialogAlert
- **Class Name**: `DeDialogAlert`
- **Tag Name**: `<de-dialog-alert>`
- **Directory**: `public/component/DeDialogAlert`
- **Documentation**: *None*
- **Description**: Modal alert dialog box element implementing `<dialog>`. Provides custom header and body content slots alongside a configurable OK confirmation button (`label-ok`).

### DeDialogConfirm
- **Class Name**: `DeDialogConfirm`
- **Tag Name**: `<de-dialog-confirm>`
- **Directory**: `public/component/DeDialogConfirm`
- **Documentation**: *None*
- **Description**: Asynchronous confirmation modal dialog. The `Confirm(message)` method presents an alert with OK and Cancel buttons and returns a Promise that resolves to `true` or `false` based on user action.

### DeDialogForm
- **Class Name**: `DeDialogForm`
- **Tag Name**: `<de-dialog-form>`
- **Directory**: `public/component/DeDialogForm`
- **Documentation**: [readme.md](./DeDialogForm/readme.md)
- **Description**: Modal dialog form component extending `HTMLElement`. Automatically populates input fields matching object properties by `name` attribute and collects edited values upon submission through `Show_Async()`.

### DeDialogLogin
- **Class Name**: `DeDialogLogin` (with `DeDialogNewAccount`, `DeDialogNewCharityAccount`, `DeDialogRecoverAccount`)
- **Tag Name**: `<de-dialog-login>`, `<de-dialog-new-account>`, `<de-dialog-new-charity-account>`, `<de-dialog-recover-account>`
- **Directory**: `public/component/DeDialogLogin`
- **Documentation**: *None*
- **Description**: Modal user authentication suite extending `DeForm`. Contains login dialogs with username/password inputs, password masking, loading indicators, error banners, and event hooks for new account registration and account recovery.

### DeDivider
- **Class Name**: `DeDivider`
- **Tag Name**: `<de-divider>`
- **Directory**: `public/component/DeDivider`
- **Documentation**: [README.md](./DeDivider/README.md)
- **Description**: Decorative SVG section divider component. Dynamically fetches and inlines SVG vector graphics from its `image/` directory according to the `div-type` attribute (e.g., `vintage-1`).

### DeFilter
- **Class Name**: `DeFilter`
- **Tag Name**: `<de-filter>`
- **Directory**: `public/component/DeFilter`
- **Documentation**: [readme.md](./DeFilter/readme.md)
- **Description**: Advanced data filtering and query builder toolbar. Supports text, dropdown select, numeric, and date/time filter criteria across compact, medium, and full views, complete with active filter chips and search refresh triggers.

### DeFooter
- **Class Name**: `DeFooter`
- **Tag Name**: `<de-footer>`
- **Directory**: `public/component/DeFooter`
- **Documentation**: *None*
- **Description**: Application footer component displaying branding, copyright notices, and a contact button that opens an embedded `<dialog>` inquiry form.

### DeForm
- **Class Name**: `DeForm`
- **Tag Name**: `<de-form>`
- **Directory**: `public/component/DeForm`
- **Documentation**: [readme.md](./DeForm/readme.md)
- **Description**: Automated form data binding component. Reads and sets values on child inputs matching the properties of an assigned JavaScript object based on each input's `name` attribute via the `.value` property.

### DeHeader
- **Class Name**: `DeHeader`
- **Tag Name**: `<de-header>`
- **Directory**: `public/component/DeHeader`
- **Documentation**: *None*
- **Description**: Top-level application header with an animated SVG path morphing overlay (`ShapeOverlays`) triggered by an animated hamburger button.

### DeImage
- **Class Name**: `DeImage`
- **Tag Name**: `<de-image>`
- **Directory**: `public/component/DeImage`
- **Documentation**: [readme.md](./DeImage/readme.md)
- **Description**: Image element wrapper providing an internal shortcut to an `<img>` tag and reactive `.value` getter/setter for the image source URL.

### DeInputImage
- **Class Name**: `DeInputImage`
- **Tag Name**: `<de-input-image>`
- **Directory**: `public/component/DeInputImage`
- **Documentation**: *None*
- **Description**: Image file input component that allows users to pick image files, generates an instant client-side preview via `FileReader`, and exposes the raw `File` reference and data URL.

### de-input-int
- **Class Name**: `DeInputInt`
- **Tag Name**: `<de-input-int>`
- **Directory**: `public/component/de-input-int`
- **Documentation**: [readme.md](./de-input-int/readme.md)
- **Description**: Non-negative / positive integer input component built on a native `<input type="number" min="0" step="1">` paired with quick-add buttons (`+1`, `+2`, `+5`, `+10`, `+20`, `+50`) and a reset-to-`0` button. Accepts and returns `null` when empty and supports optional `placeholder` and `max` attributes.

### DeInputList
- **Class Name**: `DeInputList`
- **Tag Name**: `<de-input-list>`
- **Directory**: `public/component/DeInputList`
- **Documentation**: [readme.md](./DeInputList/readme.md)
- **Description**: Dynamic list management component that maintains an array of items, instantiates DOM elements from an internal template, and fires `render` events for custom item formatting. Supports programmatic `Add(item)` and `Remove(id)`.

### DeInputPassword
- **Class Name**: `DeInputPassword`
- **Tag Name**: `<de-input-password>`
- **Directory**: `public/component/DeInputPassword`
- **Documentation**: *None*
- **Description**: Password input component featuring integrated SVG eye icons to easily toggle between masked password characters and plain text.

### DeInputPdf
- **Class Name**: `DeInputPdf`
- **Tag Name**: `<de-input-pdf>`
- **Directory**: `public/component/DeInputPdf`
- **Documentation**: *None*
- **Description**: PDF file upload element restricted to `application/pdf` MIME types with client-side file type validation.

### de-input-period
- **Class Name**: `DeInputPeriod`
- **Tag Name**: `<de-input-period>`
- **Directory**: `public/component/de-input-period`
- **Documentation**: [readme.md](./de-input-period/readme.md)
- **Description**: Relative duration input rendering a compact read-only summary (`"No period"`, `"25 minutes"`, `"1 hour, 30 minutes"`) with an edit trigger button that opens a modal `<dialog>` containing four `<de-input-int>` components (Days, Hours, Minutes, Seconds) with vertical quick-add button stacks, converting values to total milliseconds.

### DeInputRefNo
- **Class Name**: `DeInputRefNo`
- **Tag Name**: `<de-input-refno>`
- **Directory**: `public/component/DeInputRefNo`
- **Documentation**: *None*
- **Description**: Specialized reference number text input that enforces numeric-only characters by intercepting keyboard strokes, paste events, and input mutations.

### de-input-repeat
- **Class Name**: `DeInputRepeat`
- **Tag Name**: `<de-input-repeat>`
- **Directory**: `public/component/de-input-repeat`
- **Documentation**: [readme.md](./de-input-repeat/readme.md)
- **Description**: Event and timer recurrence selector allowing users to configure repeat interval (`rate`), scale (`SCALE_DAY`, `SCALE_WEEK`, `SCALE_MONTH`, `SCALE_YEAR`), weekly weekday multi-selection, and monthly recurrence mode (`MONTH_DAY`, `MONTH_WEEK`).

### DeInputTree
- **Class Name**: `DeInputTree`
- **Tag Name**: `<de-input-tree>`
- **Directory**: `public/component/DeInputTree`
- **Documentation**: *None*
- **Description**: Hierarchical tree input control rendering parent-child relationships with multi-select checkboxes, returning an array of checked IDs via `.value`.

### DeIntersection
- **Class Name**: `DeIntersection`
- **Tag Name**: `<de-intersection>`
- **Directory**: `public/component/DeIntersection`
- **Documentation**: [readme.md](./DeIntersection/readme.md)
- **Description**: Viewport visibility tracker wrapping the native `IntersectionObserver` API. Adds or removes configured CSS animation/transition classes as the target element enters or leaves the screen.

### DeLineChart
- **Class Name**: `DeLineChart`
- **Tag Name**: `<de-line-chart>`
- **Directory**: `public/component/DeLineChart`
- **Documentation**: [readme.md](./DeLineChart/readme.md)
- **Description**: Interactive vector SVG chart component supporting `smooth`, `line`, `bar`/`column`, and `span` modes. Handles single or multi-series datasets, custom `name-x`/`name-y` field mapping, date parsing/formatting, optional axis ticks and horizontal gridlines, highlight ranges, and click selection events.

### DeLink
- **Class Name**: `DeLink`
- **Tag Name**: `<de-link>`
- **Directory**: `public/component/DeLink`
- **Documentation**: [readme.md](./DeLink/readme.md)
- **Description**: Hyperlink component encapsulating an `<a>` element configured with `target="_blank"`. Binds its destination URL and text dynamically to its `.value` property.

### DeRange
- **Class Name**: `DeRange`
- **Tag Name**: `<de-range>`
- **Directory**: `public/component/DeRange`
- **Documentation**: [readme.md](./DeRange/readme.md)
- **Description**: Slider component combining a standard range input with an integrated real-time numeric/percentage indicator element.

### DeSelectImg
- **Class Name**: `DeSelectImg`
- **Tag Name**: `<de-select-img>`
- **Directory**: `public/component/DeSelectImg`
- **Documentation**: *None*
- **Description**: Image dropdown selector component. Displays the current active image and opens an image selection list (`[{value, src}]`) upon user interaction.

### DeSelectTree
- **Class Name**: `DeSelectTree`
- **Tag Name**: `<de-select-tree>`
- **Directory**: `public/component/DeSelectTree`
- **Documentation**: *None*
- **Description**: Form-associated tree picker control with selection chips, clear action, and an expandable modal tree picker for choosing items in a hierarchy.

### DeSort
- **Class Name**: `DeSort`
- **Tag Name**: `<de-sort>`
- **Directory**: `public/component/DeSort`
- **Documentation**: *None*
- **Description**: Multi-level sorting builder component. Enables users to add sorting fields, toggle sort direction between ascending and descending, and dispatch `sort` events when changed.

### DeTable
- **Class Name**: `DeTable`
- **Tag Name**: `<de-table>`
- **Directory**: `public/component/DeTable`
- **Documentation**: [README.md](./DeTable/README.md)
- **Description**: Data table component that automatically maps array objects to rows and columns, with custom cell rendering callback functions (`cellRender`) and column definitions.

### de-text
- **Class Name**: `DeText`
- **Tag Name**: `<de-text>`
- **Directory**: `public/component/de-text`
- **Documentation**: [readme.md](./de-text/readme.md)
- **Description**: Lightweight text container component that dynamically reflects its `.value` property into its inner text.

### DeTextAnims
- **Class Name**: `DeTextReveal`, `DeTextSnake`, `DeTextTypewriter`
- **Tag Name**: `<de-text-reveal>`, `<de-text-snake>`, `<de-text-typewriter>`
- **Directory**: `public/component/DeTextAnims`
- **Documentation**: [de-text-typewriter/readme.md](./DeTextAnims/de-text-typewriter/readme.md)
- **Description**: Text animation utilities featuring `DeTextReveal` (`de-text-reveal/index.js` + `style.css`) for cursor-mask reveal animations, `DeTextSnake` (`de-text-snake/index.js`) for rendering and animating text running along an SVG curve path, and `DeTextTypewriter` (`de-text-typewriter/index.js` + `style.css`) for multi-line character-by-character typewriter effects with configurable speed and optional key-click sound.

### DeTextEffect
- **Class Name**: `DeTextEffect`
- **Tag Name**: `<de-text-effect>`
- **Directory**: `public/component/DeTextEffect`
- **Documentation**: [README.md](./DeTextEffect/README.md)
- **Description**: Typographic effect component that renders text along curved SVG bezier paths with gradient fills and variable font sizing per character.

### de-toolbar-menu
- **Class Name**: `DeToolbarMenu`, `DeToolbarBtn`
- **Tag Name**: `<de-toolbar-menu>`, `<de-toolbar-btn>`
- **Directory**: `public/component/de-toolbar-menu`
- **Documentation**: [readme.md](./de-toolbar-menu/readme.md)
- **Description**: Action toolbar and popover menu widget with bundled SVG icons and optional `img-base` override. Renders configurable built-in action buttons (`show-*`, `label-*`) and custom `<de-toolbar-btn>` children in either an inline toolbar layout or a compact `<dialog popover>` dropdown menu.

### DeTree
- **Class Name**: `DeInputTree`
- **Tag Name**: `<de-tree>`
- **Directory**: `public/component/DeTree`
- **Documentation**: *None*
- **Description**: Hierarchical tree navigation view component for rendering nested parent-child trees with expandable branches and item selection.

### DeViewport
- **Class Name**: `De_Viewport`
- **Tag Name**: `<de-viewport>`
- **Directory**: `public/component/DeViewport`
- **Documentation**: [readme.md](./DeViewport/readme.md)
- **Description**: High-performance 2D canvas viewport component supporting panning, zooming, rectangular selection, and grid snapping with mouse and touch gestures.

### jopr/de-clock-2
- **Class Name**: `DeClock2`
- **Tag Name**: `<de-clock-2>`
- **Directory**: `public/app/jopr/component/de-clock-2`
- **Documentation**: [readme.md](../app/jopr/component/de-clock-2/readme.md)
- **Description**: Digital and analog composite clock component. Combines three nested `<de-dial>` circular gauges for seconds, minutes, and hours alongside text elements displaying the current month, date, weekday, and formatted 12-hour/24-hour time.

### jopr/de-edit-text
- **Class Name**: `DeEditText`
- **Tag Name**: `<de-edit-text>`
- **Directory**: `public/app/jopr/component/de-edit-text`
- **Documentation**: [readme.md](../app/jopr/component/de-edit-text/readme.md)
- **Description**: Inline editable text component. Displays a text span alongside an edit button; clicking the button opens a modal popover dialog containing the original reference text (if provided) and an input field or textarea. Upon confirmation, updates the displayed text and dispatches a `change` event.

### jopr/de-field
- **Class Name**: `DeField`
- **Tag Name**: `<de-field>`
- **Directory**: `public/app/jopr/component/de-field`
- **Documentation**: [README.md](../app/jopr/component/de-field/README.md)
- **Description**: Reusable definition field widget displaying a label (`<dt>`) and value (`<dd>`). Automatically hides itself when its value is null, undefined, or empty, and reveals itself when populated. Supports external hyperlink rendering when `field-type="link"` is set.

### jopr/de-filter
- **Class Name**: `DeFilter`
- **Tag Name**: `<de-filter>`
- **Directory**: `public/app/jopr/component/de-filter`
- **Documentation**: [readme.md](../app/jopr/component/de-filter/readme.md)
- **Description**: Advanced filter manager designed to display, configure, and persist search and view criteria. Renders trigger buttons for a filter dialog form, active filter chips with removal buttons, and automatically synchronizes filter selections with IndexedDB using the `Db` class.

### jopr/de-info
- **Class Name**: `DeInfo`
- **Tag Name**: `<de-info>`
- **Directory**: `public/app/jopr/component/de-info`
- **Documentation**: [readme.md](../app/jopr/component/de-info/readme.md)
- **Description**: Asynchronous informational modal dialog. Maintains an internal message queue to sequentially display and animate status notifications, progress messages, and process completions, automatically opening and closing its dialog host.

### jopr/de-search-multi-select
- **Class Name**: `DeSearchMultiSelect`
- **Tag Name**: `<de-search-multi-select>`
- **Directory**: `public/app/jopr/component/de-search-multi-select`
- **Documentation**: [readme.md](../app/jopr/component/de-search-multi-select/readme.md)
- **Description**: Auto-complete searchable combobox supporting multiple selections. Features an overlay popover listbox, a rendered list of selected entries with heading titles below the search field, an add button to create new options, and per-item action toolbars (edit and delete) integrated via `de-toolbar-menu`.

### jopr/de-search-select
- **Class Name**: `DeSearchSelect`
- **Tag Name**: `<de-search-select>`
- **Directory**: `public/app/jopr/component/de-search-select`
- **Documentation**: [readme.md](../app/jopr/component/de-search-select/readme.md)
- **Description**: Auto-complete searchable combobox for single item selection. Supports filtering options via text input, selection via popover listbox, clearing selection with a default "None" option, and triggering creation of new items via an integrated add button.
