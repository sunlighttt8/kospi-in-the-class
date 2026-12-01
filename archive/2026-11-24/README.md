# Historical work — not the deployed application

These exact source snapshots document the initial Supabase migration work in this chat.
The live application is `/index.html` at the repository root. Never overwrite it with these older versions.

The `.txt` suffix intentionally prevents these historical HTML and JavaScript files from being mistaken for runnable production files.

- `original.html.txt`: original v2 app pointing at the previous project.
- `prepared-index.html.txt`: initial prepared app pointing at the new project; predates later v3/v4 work.
- `verify.mjs.txt`: original integration test. It changes the database by creating a test room/player and playing four rounds; it does not automatically delete the test room. It is not compatible evidence for the current v4 application.
- `deploy.mjs.txt`: historical deploy helper. Its execution was blocked before authentication or publication. Its original-content guard would reject the now-changed main branch. Do not remove this protection to publish an obsolete version.

Historical test result: host creation, student join, polling reads, four-round order/settlement flow, ranking, reset, outsider room access/write denial, and late-order denial passed on 2026-11-24. DOM rendering and timers were stubbed. The explicitly identified test room was deleted afterward via the management connection; the three public game tables were then empty. No claim is made about their present row counts.

The third-party Supabase SDK cache and temporary test-room identifier file are excluded. The test's pinned CDN URL identifies the SDK version. No credentials or student data are included.
