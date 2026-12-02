# Connectrio Maths at Home (parents' edition)

A small static web app for parents using the Connectrio cube wallet. No build step, no database, no tracking.

- Published with GitHub Pages from the `main` branch, root folder. Test address: https://numerasee.github.io/connectrio-maths-at-home/ (not for the QR code).
- `wallet/` is the address the printed QR code points to. It forwards to the app, so the app can move without reprinting.
- All parent-facing words are in `js/content.js`. Board pictures are drawn by `js/diagrams.js` from the maths in `js/models.js`.
- After any change, bump `VERSION` in `sw.js` so phones fetch the new files.
- Custom domain: add a `CNAME` file containing the domain (for example `maths.numerasee.com`), then point a DNS CNAME record at `<github-username>.github.io`.

© PRIMARY NumeraSee
