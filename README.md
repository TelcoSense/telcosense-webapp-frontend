# TelcoSense web application

The public team page at `/` links to the rainfall map at `/rain` and temperature map at `/temp`. The sign-in page is at `/login`. Administrators sign in with their username and password and confirm account changes with their password.

The landing page requests current weather from `https://meteo.telcosense.cz/api/meteo`. Near the viewport, the station preview also loads 12 hours of measurements from `https://meteo.telcosense.cz/api/graph` and plots temperature, humidity, rain rate and five-minute mean wind speed. The minimum and maximum values use the original readings. Both requests omit cookies and credentials. If history is unavailable, the current readings remain visible. Allow `https://meteo.telcosense.cz` in the site's `connect-src` policy. If the public service is unavailable, the preview shows Brno time and the local solar cycle. The miniature station uses WebGL for wind, cloud and precipitation animation. It falls back to CSS and canvas when WebGL is unavailable. The weather and board animations start automatically, including when the operating system requests reduced motion. Open `/?motion=off` to keep both still while readings update. The sky adapts the animation, lighting and assets from [TelcoSense Meteo](https://meteo.telcosense.cz). See [sky credits](public/sky/CREDITS.txt) for attribution and licenses.

The hardware section loads a compressed 3D model of the environmental station when it approaches the viewport. Three.js renders the board as you scroll. The still KiCad render remains available when animations are off, data saving is enabled, WebGL 2 is unavailable or the model fails to load.

The public GLB contains simplified component geometry and a texture of the visible board surface. It omits inner copper layers, net names and silkscreen. Keep the original CAD export outside this repository. When replacing the display model, centre the board at the origin with the component side facing positive Z, the sensor connectors toward positive Y and the board width set to two scene units.

## Map archive

The two maps use the same image archive as the radar viewer. **Map layers**
includes TelcoRain intensity and TelcoRain 1h sum on the rain map. The
temperature map offers TelcoTemp CML, the TelcoTemp reference built from
ČHMÚ stations and the separate ČHMÚ temperature product. Use **Compare maps**
to put two layers side by side.

Open **Historic** to browse the selected layer's daily coverage since 2025.
Each year strip opens a month. Hover or focus a day to see its occupied time
slots, or choose **Latest day**. Pick a day and use **Apply range** to show
the layer on the primary map. Days follow UTC. The start and end fields
show the equivalent times in the selected display zone and remain editable.
Editing just the time fields preserves the active overlays.

## Development

Use Bun in WSL or Linux. A normal public clone includes all styles, fonts and logos needed for development and production.

```sh
bun install --frozen-lockfile
bun run dev
```

Open http://127.0.0.1:3001. Vite proxies `/api` to the web backend on loopback port 5001. The backend communicates with the radar service on port 5000. Use a separate development config for local HTTP cookies. No database or radar credentials belong in the frontend.

After a production build, run `python scripts/test-archive.py` with Playwright
and Chromium installed to exercise the map controls with offline fixtures.

## Refreshing the design

Only maintainers refreshing the shared design need access to the pinned submodule. Like Gateway, this app tracks the exported stylesheet in `src/ui`, the assets it uses in `src/assets` and the font licenses in `public/assets`.

```sh
git submodule update --init vendor/telcosense-design
bun run design:export
bun run build
```

To adopt a newer design revision, check it out in the submodule before exporting. Review and commit the updated files and the submodule pointer together.

## Production

The [VM updater](https://github.com/TelcoSense/telcosense-webapp-backend/blob/main/deploy/README.md) builds both public main branches over HTTPS without fetching submodules. The footer and maps show the frontend version from `package.json` and the live backend version from `/api/version`. The updater packages the frontend with `git archive` to append its seven-character Git revision. Local checkouts show `-dev`.

For manual builds, run `bun run build` and serve only `dist` over HTTPS. Route `/api/` to the web backend before applying the fallback to `index.html` for Vue routes. See the backend deployment guide for the reverse proxy settings. The frontend build includes the shared fonts and their licenses. Run `bun audit` after dependency changes.

## License

This project is licensed under the MIT License. See the `LICENSE` file for details.

## Acknowledgements

This output was financed through the projects “Precipitation Detection and Quantification System Based on Networks of Microwave Links” (SS06020416) and “Spatial Air Temperature Monitoring Using Microwave Links Data” (SS07020434), which are co-funded with state support from the Technology Agency of the Czech Republic under the Environment for Life Programme and further funded within the National Recovery Plan from the European Recovery and Resilience Facility.

<p align="center">
  <img src="src/assets/tacr.png" alt="Technology Agency of the Czech Republic" height="64" />
  &nbsp;&nbsp;&nbsp;&nbsp;
  <img src="src/assets/eu.png" alt="European Union" height="64" />
</p>
