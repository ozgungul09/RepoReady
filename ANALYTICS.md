# Optional aggregate counts

The public build ships with an empty endpoint. Activity is optional and off by default. Local totals use UTC days. Old entries are discarded on the next use after seven days. Use Activity & privacy to erase them. The local mode is independent of sharing.

## Hosting

1. On a Node 24 host, copy counter.js outside the public document root. Set RR_DATABASE to an absolute path in a private directory. Run `node counter.js`. The server listens on loopback port 8787.
2. Reverse proxy only POST /count through HTTPS. Disable access logs, limit request rates and request sizes, and keep the database outside any public directories. Never serve the database as a static file. Confirm the host's logging and retention settings before enabling collection.
3. Set endpoint in activity.js to that HTTPS URL, review the activity disclosure and publish. Consent is per endpoint. The site skips sending when Do Not Track or Global Privacy Control is enabled.
4. With the same RR_DATABASE, run `node counter.js --report` on the host. No reporting endpoint is exposed. Test with a separate database first.

The collector stores only event category, UTC day and total. It prunes old rows at startup and on accepted events. Network infrastructure still handles IP addresses. These events are opt-in and can be spoofed. They measure activity, never unique people. Do not use counts as a proxy for verified installations.

For source comparisons, compare dates of public posts with daily home, profile and README views and completed scans. Correlation does not prove referral. No referrer or query string is collected.
