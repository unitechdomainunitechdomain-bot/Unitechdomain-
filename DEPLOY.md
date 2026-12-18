# Unitech TV Repair Services — deployment handoff

This package contains the Hyderabad website, its media, the Node.js server, the admin interface, and the initial business content. Source revision `c455e382d3e8451dfd8e5772c2e1531dd68958f1`.

## Launch the website and admin

1. Extract the ZIP and use the folder containing `package.json` as the application root. Choose a Node.js host with a persistent disk. Use a supported Node.js LTS release of version 20 or newer. The app has zero npm dependencies and needs no build step.
2. Before the first start, set `ADMIN_INITIAL_PASSWORD` to a unique strong password in the host's secret settings. The server creates the admin account on first startup. The login email is `admin@unitechtvrepair.in`. Share the password privately with the owner.
3. Point `UNITECH_DATA_DIR` at a writable directory on the persistent disk, outside the public folder. Copy the included `data/site.json` there on the first deployment. Preserve this directory across releases and back it up. It stores website edits and the password hash.
4. Set the start command to `npm start`. The server listens on the host's `PORT`, defaulting to 3000. Route all paths, including `/api/`, to this single Node service. If the hosting setup requires a static public root, expose only `dist/`. Keep the data directory private.
5. Connect `unitechtvrepair.in` in the host's domain settings. Apply its DNS instructions and enable HTTPS. The supplied canonical URL and sitemap already use this domain.

## Verify before handover

- Open the homepage on a phone. Tap the blue Call now button and verify the dialer shows +91 97017 75558. Check the green WhatsApp link opens the same business number.
- Open `/admin.html` over HTTPS, sign in, and verify the business details. Restart the service and confirm the saved details and login persist.
- Check `/api/content`, `/robots.txt`, and `/sitemap.xml` on the production domain. Once live, the domain owner can submit the sitemap in Google Search Console.
- For an isolated local smoke test, run `npm test` in a fresh shell before setting the production password environment variable. The test creates temporary data for its own account.
