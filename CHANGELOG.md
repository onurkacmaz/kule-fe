# Changelog

All notable changes to this project are documented in this file.
The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/).

## [Unreleased]

### Added

- Web push / PWA alerts: the app is installable (a manifest with home screen icons, opening standalone on the dashboard) and a hand written service worker shows push notifications, caching nothing, since alerts are live data. The notification settings gain "Alerts on this device": turning it on asks for permission, subscribes the browser, and every phone and laptop is switched separately. Outage and escalation notifications carry an Acknowledge action that takes the incident without signing in. iOS only delivers push to an app installed on the home screen, so the settings ask for that first there. The push channel type sits among the other notification channels, with the same "Send test" action.

### Changed

- The marketing site (landing, features, pricing, legal and contact pages) is redrawn on one continuous frame: side rails from the header to the footer, ruled sections with crosshair marks, and cell grids. The hero shows the logo's tower built from check squares, read as a diagram: each tier is a monitor with its uptime, the top tier is the status page, and one outage is ringed and labelled. Feature cells show the data each check deals in instead of icons, a new section gives copyable heartbeat snippets for cron, bash, Node.js and Python, pricing columns line up row by row, and the footer ends on the name set large.
- The app is redrawn in the same language. The sidebar gives way to a top bar (the mark, the organization switcher, a compact plan meter and the account menu) with the sections as tabs that stay on screen while the page scrolls; on narrow screens they scroll sideways and bring the current one into view. Stats on the dashboard, monitor and report pages are strips of cells, cards are flat, and monitor, incident, maintenance and status page states are a dot and a word instead of tinted pills. Uptime bars in the app show healthy days in a neutral tone so only days with trouble stand out, while public status pages keep their green. Response time charts use a neutral ramp, with p50, p95 and p99 as steps of one tone and a key. Page sections use underlined tabs, cancel buttons are quiet beside the one solid action, and the sign-in pages sit on the framed sheet.

### Security

- Next.js is upgraded from 16.4.2 to 16.4.6 for a published security advisory.
