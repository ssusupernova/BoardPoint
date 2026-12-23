# BoardPoint Android UI audit

## Scope and results

74 route files and 4 layouts under `src/app` were traced through 429 reachable TypeScript modules. The source pass checked component imports, inline and named styles, platform branches, images, safe areas, navigation, typography, and loading/error/empty state paths. All 13 native modal declarations had `onRequestClose`. A source scan cannot prove that every branch renders correctly.

**S** = source/dependency scan. **W** = also rendered in headless Edge at 320, 360, 375, 390, 412, 430 and 480 CSS pixels wide, height 700. **Android runtime remains pending for every entry.** Paths below are file stems relative to each directory, so dynamic routes count once. `index` denotes the directory's entry screen.

| Area | Status | Route inventory |
| --- | --- | --- |
| Layouts (4) | S | `_layout`, `renter/_layout`, `landlord/_layout`, `admin/_layout` |
| Entry and authentication (4) | W | `index`, `(auth)/choose-role`, `(auth)/sign-in`, `(auth)/sign-up` (renter and landlord) |
| Other entry routes (4) | S | `home`, `complete-profile`, `auth/callback`, `(auth)/landlord-verification-start` |
| Renter (20) | S | `index`, `alerts`, `applications`, `bills`, `history`, `maintenance/index`, `maintenance/new`, `payment-methods`, `payments`, `preferences`, `profile`, `profile-edit`, `receipts/[id]`, `recommended`, `rooms/index`, `rooms/[id]`, `rooms/request`, `saved`, `settings/[section]`, `tenancy` |
| Landlord (32) | S | `index`, `bills`, `change-password`, `edit-profile`, `expense-details`, `expense-new`, `expenses`, `leases`, `maintenance`, `notification-settings`, `notifications`, `payment-details`, `payment-new`, `payments`, `profile`, `properties`, `property-details`, `property-map`, `property-new`, `reports`, `requests`, `room-details`, `room-new`, `rooms`, `settings/[section]`, `statement`, `statements`, `tenant-details`, `tenant-new`, `tenants`, `verification`, `verification/pending` |
| Admin (14) | S | `index`, `accounts/index`, `accounts/[id]`, `analytics/index`, `audit-logs/index`, `moderation/index`, `moderation/[id]`, `notifications/index`, `reports/index`, `reports/[id]`, `settings/index`, `verification/index`, `verification/[id]`, `verification/review/[id]` |

Preference branches: location, essentials, preferences and review. Settings include password, notifications, help, privacy and terms for renters, plus landlord account information, privacy and terms. Shared overlays include relationship and compact selectors, billing period and calendar, save and sign-out confirmation, photo manager, room picker, image viewer, dashboard filter and admin sheets.

## Findings and changes

- The affected card styles combined native elevation and CSS box shadows on translucent surfaces. Several controls also drew absolute-fill blur layers, including an unclipped dark layer inside the floating pill. Android now uses a single rounded surface and native elevation for those cards, with an opaque pill. These are source-level explanations pending device confirmation. The profile, role and tenancy content wrappers did not need new clipping.
- The sky glow extended 60 px outside the page. Clipping only the decorative layer fixed the measured web overflow. Final Edge run: 35 page/width combinations with matching document and viewport widths and no out-of-bounds input, button or radio controls. The relationship sheet rendered opaque ivory, with the last option reachable. Cancel, backdrop dismissal and selecting Other passed at all widths.
- Layout changes cover shared screen padding, tab offsets, landlord scroll padding, modal insets, and measured room action height. Admin uses an inset-aware drawer. Android-style offset checks passed for simulated bottom insets 0, 16, 24, 48 and 64.
- The dashboard omitted its photo prop. The card now tries the assigned room's photos, property cover and gallery through the existing listing URL resolver. It distinguishes missing media from a load failure. The hosted account's uploads were not inspected.
- The signup prompt had no font family. Weight-only legacy sheets now select named Poppins faces on Android. Fixed corrupt source literals and added narrow display-only punctuation repair for notifications. Font mapping and punctuation sanity checks passed.

## Source file guide

- `src/theme/{colors,shadows,boardStyles}.ts`, `src/app/_layout.tsx`, `src/components/glass/{GlassBackground,GlassCard,GlassIconButton,GlassSearchBar,StepProgressIndicator}.tsx`.
- `src/components/navigation/{FloatingBottomNavigation,RenterScreen}`, `src/components/common/{ScreenContainer,ProfileIdentityCard,DialogBackdrop.tsx,SignOutConfirmation,CompactSelectField,BillingPeriodFilter,MapOverlay}` and `src/components/renter/{CalendarModal,SaveConfirmationModal,SelectField,FrostedCard,dashboard/PropertyCard,rooms/FeaturedRoomCard,notifications/NotificationCard}`.
- `src/services/renterBilling.ts`, `src/utils/notificationText.ts`, `src/components/auth` prompt, divider, error, Google and remember/forgot styles; `src/components/admin`, `src/app/admin`, `src/components/landlord`, `src/styles/landlord`, `src/app/landlord/_layout.tsx` and `src/app/(auth)/landlord-verification-start.tsx`.
- `src/screens` changes cover Get Started, both dashboards, tenancy, room detail, landlord account/verification, property/room/tenant management, map, billing, payment records/details, statements, expenses, reports and notifications. Many files only opt into the shared font mapping.

## Remaining device pass

ADB and Android SDK tools were unavailable. With a rebuilt APK, test each role on gesture and three-button navigation. Check rounded shadows, avatar overlap, all five tab destinations, last scroll targets, keyboard resize, hardware Back, small screens and large text. Exercise all dialogs, dropdowns, maps, preference steps, real images and authenticated loading, empty, populated and error states. Verify the reservation with a permitted renter account and compare live room/property image paths. No hosted data or authorization changes are needed for this audit.
