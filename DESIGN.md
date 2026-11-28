# TREK interface context

TREK is a collaborative travel planner with desktop and mobile shells. Upgrades retain the fork's debranded presentation, Traditional Chinese and zh-HK behavior, financial controls and source/legal access.

The maintained [appearance contract](client/src/theme/README.md) owns visual tokens and theme behavior. `client/src/index.css` defines tokens; `applyAppearance` and `theme-boot.js` apply user preferences. Mobile geometry uses the existing `m-*` tokens and shared sheet chrome. Preserve this identity when integrating upstream layouts.

Reuse `CurrencySelect` for common-currency semantics, `CustomDatePicker` for localized dates, `DialogShell`/`MSheet` for editing and `ConfirmDialog`/`MConfirmSheet` for destructive confirmation. Use existing toast and translation providers. Do not duplicate a screen's equivalent primitive.

The upgrade workflow contract is [v4.3.3 integration decisions](docs/agents/upgrades/v4.3.3.md): opening Costs is read-only, missing rates are explicitly reported, rate writes use preview then apply, and payment deletion is confirmed. Keep one payment ledger, original-currency editing and parity between desktop/mobile calculations. Shared selectors/hooks own currency conversion and form rate state.

Validate narrow mobile and desktop layouts, keyboard-accessible controls, localized labels, loading/error states, and All Days versus timeline recovery. Record actual browser evidence in the upgrade ledger; code inspection alone is not rendered verification.

The Plan page preserves the upstream v5.1.0 row layout, address line and actions. Automatic timing and Day start time remain TREK features. Ordinary visits show only the calculated start/end range in the upstream metadata line; stay controls, fixed-time labels and timing warnings are not added to rows. The desktop place edit modal and mobile place edit sheet own a draft stay-duration field for the selected visit, saved only with Save and discarded on Cancel. A fixed End disables the stay field and preserves its saved duration. Stay changes use the assignment store/repository, never the pool place duration. Tour facts and editing remain upstream-owned.

Timing controls and scheduling remain in the shared itinerary model. The automatic-timing switch saves immediately. Day start opens its existing editor. Route connectors retain the existing travel-time behavior. Mobile Travel hides day timing controls while Plan retains them.

Day timing uses one shared compact row on desktop and mobile: Automatic timing label and switch, then a clock/time disclosure. The time is hidden when disabled. Preserve the time and switch at narrow widths; truncate the label with its full accessible name and title. The start editor expands below the row. Both targets retain a 44px minimum height.
Below 190px of timing-row content width, hide the visible switch label instead of leaving a single clipped letter; its full accessible name and tooltip remain available.

The v5.2 integration uses the canonical assignment_stay draft and stay_minutes payload, including zero, clearing to inherit, and the seven-day limit. Ordinary visit forms retain the slider and presets plus exact minute entry; tour forms keep the upstream duration editor.
