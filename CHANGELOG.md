# Changelog

All notable changes to this project are documented in this file.
The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/).

## [Unreleased]

### Added

- Web push / PWA alerts: the app is installable (a manifest with home screen icons, opening standalone on the dashboard) and a hand written service worker shows push notifications, caching nothing, since alerts are live data. The notification settings gain "Alerts on this device": turning it on asks for permission, subscribes the browser, and every phone and laptop is switched separately. Outage and escalation notifications carry an Acknowledge action that takes the incident without signing in. iOS only delivers push to an app installed on the home screen, so the settings ask for that first there. The push channel type sits among the other notification channels, with the same "Send test" action.

### Changed

- The marketing site (landing, features, pricing, legal and contact pages) is redrawn on one continuous frame: side rails from the header to the footer, ruled sections with crosshair marks, and cell grids. The hero shows the logo's tower built from check squares, read as a diagram: each tier is a monitor with its uptime, the top tier is the status page, and one outage is ringed and labelled. Feature cells show the data each check deals in instead of icons, a new section gives copyable heartbeat snippets for cron, bash, Node.js and Python, pricing columns line up row by row, and the footer ends on the name set large.

### Security

- Next.js is upgraded from 16.4.2 to 16.4.6 for a published security advisory.
