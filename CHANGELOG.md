# Changelog

All notable changes to this project are documented in this file.
The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/).

## [Unreleased]

### Added

- Web push / PWA alerts: the app is installable (a manifest with home screen icons, opening standalone on the dashboard) and a hand written service worker shows push notifications, caching nothing, since alerts are live data. The notification settings gain "Alerts on this device": turning it on asks for permission, subscribes the browser, and every phone and laptop is switched separately. Outage and escalation notifications carry an Acknowledge action that takes the incident without signing in. iOS only delivers push to an app installed on the home screen, so the settings ask for that first there. The push channel type sits among the other notification channels, with the same "Send test" action.
- Legal pages for Türkiye and the EU: a KVKK information notice at `/kvkk` and a cookie policy at `/cookies`, whose table is built from the constants that set each cookie and storage key (all strictly necessary, so there is no consent banner). Every legal page and the contact page end with the operator's details that the 2022 e-commerce regulation (art. 5) asks for: legal name, brand, MERSIS number, tax ID, address, phone, e-mail, KEP address and chamber, leaving out the ones not set. The privacy policy gains its legal grounds, a section on status page subscribers, the feature flag provider and the right to complain, and every document has its own "last updated" date. Sign-up asks to accept the terms only and links the privacy policy and KVKK notice as information, the status page e-mail subscription says what the address is used for, the plans page notes auto-renewal, and the footer links the two new pages.

### Changed

- The operator's legal details are read from the server's environment on each request instead of being built into the image: `LEGAL_COMPANY`, `LEGAL_ADDRESS`, `CONTACT_EMAIL`, `LEGAL_MERSIS`, `LEGAL_TAX_ID`, `LEGAL_PHONE`, `LEGAL_KEP` and `LEGAL_CHAMBER` replace the `NEXT_PUBLIC_` variables, so a change takes effect without a rebuild.
- The marketing site (landing, features, pricing, legal and contact pages) is redrawn on one continuous frame: side rails from the header to the footer, ruled sections with crosshair marks, and cell grids. The hero shows the logo's tower built from check squares, read as a diagram: each tier is a monitor with its uptime, the top tier is the status page, and one outage is ringed and labelled. Feature cells show the data each check deals in instead of icons, a new section gives copyable heartbeat snippets for cron, bash, Node.js and Python, pricing columns line up row by row, and the footer ends on the name set large.
- The app is redrawn in the same language. The sidebar gives way to a top bar (the mark, the organization switcher, a compact plan meter and the account menu) with the sections as tabs that stay on screen while the page scrolls; on narrow screens they scroll sideways and bring the current one into view. Stats on the dashboard, monitor and report pages are strips of cells, cards are flat, and monitor, incident, maintenance and status page states are a dot and a word instead of tinted pills. Uptime bars stay green, and response time charts draw p50, p95 and p99 as light to strong steps of blue with a key. The plan meter in the top bar opens a popover with the plan's usage (monitors, status pages, members, checks this month) and a link to manage or upgrade it, and the open incident count is a solid counter on its tab. Forms share one flat language: fields and buttons without shadows or tinted fills, settings card footers on the card's own surface, and option pickers (monitor type, channel type) as a block of cells with a radio mark instead of outlined tiles. Page sections use underlined tabs, and cancel buttons are quiet beside the one solid action. Cell blocks draw their outer border in the same tone as the rules inside them, tab bars no longer show a stray vertical scrollbar, and the status pages, reports and billing screens no longer scroll sideways on phones.
- Date and time fields (audit log filters, maintenance windows, on-call schedules and overrides) open the app's own calendar in a popover instead of the browser's date picker, with month and day names in the app's language. A date and a time share one field that reads like "Nov 29, 2026, 09:00", with the time under the calendar, so narrow dialog columns no longer scroll sideways; quiet hours drop the browser's clock popup.
- The sign-in pages (sign in, sign up, password reset, two-factor, e-mail verification, invitations and the first organization) are split in two on the framed sheet: the landing page's tower with its monitor labels on the left, centred with the form so a tall screen does not open a gap, and on the right a form set on the page instead of in a card, with a way back home and the legal links. Creating another organization from the app moves onto the same split screen, with the form on its own and a way back to the dashboard in place of the way home.

### Fixed

- Opening an audit log entry that recorded no changes (the API sends `changes: null`) no longer crashes the page.
- The audit log's From and To date filters no longer collapse to a sliver on wide screens; each has room for a full date.

### Security

- Next.js is upgraded from 16.4.2 to 16.4.6 for a published security advisory.
