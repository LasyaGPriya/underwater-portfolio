# Lasya G Priya | Python Full Stack Developer

A single-page React and TypeScript portfolio. The main scene uses Three.js, WebGL 2 and local GLB models. The site has no API keys, hosted dependencies, tracking code, embedded videos or submission server. All content is local, including fonts and the downloadable résumé. The project has not been published.

## Open the preview

Open the separate **Lasya-G-Priya.html** file in a current desktop browser. It is self-contained. If a chat, file or mail viewer disables scripts, download the file first, then open the downloaded copy with a browser. WebGL 2 with hardware acceleration gives the full effect.

Use **Recruiter Mode** in the header for the light, compact layout. Use **Ocean View** to return. The compass moves to About Me. Each project has a **View details** button. Escape closes the dialog. On a phone, use the three-line menu. You can move directly to any section.

## Explore the reef

Choose the sliders icon at the bottom right and select **Explore reef**. This hides the text temporarily so you can tap animals behind the cards. The arrows on the top bar move between habitats. Scrolling and swiping still work. The bar identifies moving targets as you point at them. Select **Exit reef** or press Escape to return to the same place in the portfolio. You can also interact directly with animals in the uncovered areas around the text.

Keep motion enabled to see animal reactions. If the device requests reduced motion, select Play when you are ready. The two closed pearl shells open on tap, reflect sunlight and close again after about seven seconds. Tap an open shell to close it sooner. The crabs dig and come back after about five seconds. The two octopuses have separate ink and escape cycles. These six controls support Tab and Enter or Space. The other animal reactions use pointing or touch.

| Section | What to try with WebGL 2 and High quality |
| --- | --- |
| Home | Tap the turtle to send it on an arcing dive and watch for its return. Tap a dolphin to quicken the pod. Scatter the yellow tangs or send the blue tangs into cover. |
| About Me | Approach the anemones, send the clownfish into shelter, turn the angelfish or startle a butterflyfish pair. |
| Skills | Watch the spiny porcupinefish inflate and recover. Tap the lionfish to fan its fins. Approach the seahorse beside the plants. Look for the patterned mandarinfish. |
| Projects | Release octopus ink, open the chest, disturb the silver school and approach the moray in the cave by the wreck. |
| Experience | Tap the manta to bank and approach. Tap the southern stingray to lift it from the sandy bottom. |
| Education | Approach a crab, disturb the lobster or shrimp, watch for a starfish arm curling and move past the arch and stone bust. |
| Certifications | Find both pearls and open the treasure chest again. Tap the smaller shells to rotate them. |
| Contact | Tap a jellyfish for a swimming pulse or the Humboldt squid for an ink jet. Listen for the passing humpback. |

The whale's moving shadow, the pod and the turtle can recur in several sections. A humpback pass ordinarily repeats after about 28 seconds of animation time. Tapping the whale accelerates the current pass. Fish, bubbles and vegetation respond to the pointer. The current influences drifting particles, trailing tentacles, plants and plumes. A cooldown separates occasional unscripted reactions.

### Sound and display

Use the speaker icon to start sound. The sliders panel has master volume, independent water ambience and animal sound switches, night lighting, a compass link to the next section and Auto, Low, Medium or High quality. Sound starts off. The depth display is a simulation tied to the page position. Auto adjusts WebGL resolution and population when rendering slows. Recruiter Mode unloads the ocean scene and stops audio.

Dolphin whistles and the whale vocalization use field recordings. Calls pan with their sources and share a playback slot. Distance affects volume, and a depth filter softens the upper frequencies. The background water is a generated loop. The bubbles, creak, shell clicks, sand and escape noises are synthesized. The dolphin recording includes a buzz. There is no separate calibrated echolocation track.

## Work on the source

Use Node.js 22.12 or newer in the 22 line, or Node.js 24, with npm. The project was built with Node.js 24. Extract the ZIP, open a terminal inside the folder containing package.json and run the following commands.

~~~sh
npm ci
npm run dev
~~~

Open the local address Vite prints. Stop the server with Ctrl+C. The direct URL suffix `?recruiter=1#projects` starts in the compact view at Projects. That mode avoids starting the renderer. A standard development or production build must be served over HTTP. The separate single-file export also runs from disk.

### Check and build

~~~sh
npm test
npm run build
npm run preview
~~~

The tests check the portfolio records, heading destinations, PDF header, turtle swim timing, tap response, ink and burrowing effects, animal sounds and stereo positioning, texture formats and all embedded GLB buffers, including meshopt decompression and the nine-joint turtle skin. The production build runs TypeScript first, then writes static files to `dist/`. A ready-built copy is included in the ZIP. Rebuild after every change. Do not edit the generated files directly.

Use `npm run offline` to generate a new `portable/Lasya-G-Priya.html`. This step bundles scripts, styles, fonts, textures, models, audio, credits and the PDF. The larger file is convenient for private review. The ordinary production build streams assets separately.

## Edit content

- Update `src/data/portfolio.json` for the name, introduction, contact channels, skills, experience, education, certifications and projects. Both views read this file. Dates, marks and titles come from the supplied résumé. The introduction and résumé copy have been rewritten to focus on full stack development.
- The internship's Django store is also the April 2026 project. The paper is included in the vandalism detection preview. Project links, screenshots, credential URLs and live demos were not supplied. The profile links use the URLs in the résumé. The email and telephone links use the visitor’s configured applications.
- The display order of project and skill icons is in `src/components/Portfolio.tsx`. If you add or remove records, update these lists and the expected counts in `scripts/test.mjs`. Update the page title and social metadata in `index.html` if the identity changes.
- Replace `public/resume/Lasya-G-Priya.pdf` with a reviewed PDF under that name, or regenerate the supplied one-page version with Python. To use the optional generator, install ReportLab with `python -m pip install reportlab` and run `python scripts/resume.py` from the project folder. On Windows, `py` can be used in place of `python`. The template is sized for this set of records. Review page fit if you change their length.
- `src/styles/main.css` controls colour, responsive layout, glass panels and reduced motion. `src/App.tsx` handles navigation, quality settings, the rendering lifecycle and pointer input.

## Marine scene and assets

| File | Role |
| --- | --- |
| `src/scenes/world.ts` | Camera movement, WebGL setup, progressive model loading, visibility, fog and quality |
| `src/scenes/motion.ts` | Shared swim path and stroke timing, including tap response |
| `src/scenes/shells.ts` | Procedural shell ridges, hinged valves, pearls, lighting and placement |
| `src/scenes/turtle.ts` | Procedural strokes, glide, head tracking, rear flippers and depth changes |
| `src/scenes/fish.ts` | Independent paths and two instanced sardine groups with local alignment, cohesion and separation |
| `src/scenes/encounters.ts` | Section-specific animal paths, vertex deformation, group movement, turning and target projection |
| `src/scenes/reef.ts` | Coral, vegetation, rocks, sand geometry, ruins, submersible and chest |
| `src/scenes/waterLife.ts` | Animated translucent jellyfish, tentacles, bubbles and suspended particles |
| `src/shaders/water.ts` | Surface distortion, approximated reflections, refraction, light shafts, moving caustics and fin deformation |
| `src/scenes/fallback.ts` | Canvas playback of model poses when WebGL 2 is unavailable |
| `src/scenes/lagoon.ts` | Swimming paths for dolphins, blue tangs, yellow boxfish and mahi-mahi |
| `src/scenes/crab.ts` | Instanced crab anatomy and moving claws, legs and eyes |
| `src/scenes/burrow.ts` | Sand mounds and the surface that hides the crabs as they dig |
| `src/scenes/visitors.ts` | Humpback whale passes, octopus movement and escape paths |
| `src/scenes/octopus.ts` | Octopus bodies, curling arms and suckers |
| `src/components/plumes.ts` | Moving ink clouds and sand particles |
| `src/scenes/interaction.ts` | Shared shell angles, crab positions and interaction states |
| `src/components/ReefActions.tsx` | Pointer and keyboard controls, crab return timer, sand and bubble particles |
| `src/components/ambience.ts` | Stereo sound loop, depth filtering, underwater currents and spatial effects |
| `public/audio/reef.mp3` | 32-second loop with a crossfaded seam, included in the offline export |
| `public/audio/pod.mp3` | Dolphin field recording panned across the stereo field |
| `public/audio/whale.mp3` | Humpback calls that follow the whale’s position |

The package contains 56 compressed GLBs plus articulated octopuses, crabs, shell valves, tentacles, underwater particles and lighting generated at runtime. The turtle has a nine-joint rig. Other fish use distinct textured meshes and procedural deformation. The original ten additions are the yellow tang, regal angelfish, copperband butterflyfish, royal gramma, mandarinfish, green chromis, lyretail anthias, humphead wrasse, giant trevally and anchovy. Their proportions, tail contours, pigmentation and fin placement are modeled separately. The spiny porcupinefish supplies the inflation behaviour. Its shader changes the belly profile while leaving the tail free to flex.

Other fish include blue tang, yellow boxfish, mahi-mahi, clownfish, Moorish idol, longnose butterflyfish, parrotfish, lionfish, titan triggerfish, giant grouper, bluefin tuna, flying fish, great barracuda and sardines. The two sardine groups share one instanced mesh with up to 84 members. Additional species include a spotted moray, southern stingray, giant manta, seahorse, lobster, shrimp, sea urchin, starfish, squid, moon jellyfish and lion’s mane jellyfish.

### Scope and performance

The detailed scene needs WebGL 2. The Canvas fallback uses animated frames rendered from the models, including the puffer deformation and chest hinge. It has simpler motion, lighting, reactions and hit testing. Small screens and lower quality tiers show fewer animals. The 3D models are optimized for web delivery. Some are artistic approximations. The main turtle uses skeletal animation. Most other animals use procedural vertex motion or articulated parts. Steering, sheltering, sand, current, whale shadow and light shafts are visual simulations. Fish can overlap when viewed from one angle. The wreck and caves use fixed scenery, with scripted paths near the openings. There is no fluid solver, universal collision system or free-swimming camera.

### Optional fish modeling tool

The finished meshes are bundled. To edit the ten custom species, use the optional source in `model-source/fish.mjs`. In that directory run `npm install`, then `npm run export`. The script writes new meshes to `model-source/exports/`. Inspect desired exports before copying them into `public/models/`. Fine scale grain varies between exports. The modeling dependencies are separate from the portfolio and are never loaded by the website.

### Replace models or textures

1. Keep the filenames in `public/models/` or update the relevant scene module. Use a self-contained GLB with embedded textures, Y up, and a forward direction of positive Z. The original fish loader uses the first mesh. The encounter loader supports multipart models. Recheck size and orientation. Meshopt is supported. Use JPEG or PNG for embedded textures with this loader configuration.
2. The turtle has a skinned mesh with the joints `body`, `neck`, `head`, `frontL`, `frontR`, `tipL`, `tipR`, `rearL` and `rearR`. The rig was added to the original surface mesh. The TypeScript animation drives the bones at runtime. A replacement skeleton needs the matching joint names and axes or updated rotation code.
3. Keep the wide sunlit scene in `public/textures/sun.webp`. The four equal quadrants of `atlas.webp` hold the reef, station, ruins and treasure grotto in reading order. The WebGL shaders sample the atlas with a small inset.
4. The instant poster uses `turtle.webp` and `pearl.webp`. The fallback uses separately rendered poses in `glide.webp` (8 columns by 8 rows, 704 by 496 pixels per pose), `shells.webp` (16 columns by 8 rows, 256-pixel squares for shells, hinge angles and crab poses), `lagoon.webp` (16 columns by 4 rows, 288-pixel squares for dolphins and reef fish) and `fins.webp` (10 columns by 12 rows, 152-pixel squares). The new shelf.webp sheet has 12 columns and 27 rows of 160-pixel poses. The other sheets are `octopuses.webp` (10 columns by 4 rows, 208-pixel squares) and `humpback.webp` (6 columns by 4 rows, 448 by 304 pixels per pose). Replacing a model or editing procedural geometry leaves those sheets unchanged. Render matching poses in Blender or another renderer when replacing the animals, or adjust the frame coordinates in the fallback module. The fallback has fewer species and simpler parallax, particles, sunlight and motion.
5. Add the licence and attribution of each replacement to `public/credits.txt`. Check permission to redistribute assets in the source archive and offline HTML. Then rebuild, test and export again.

## Hosting, when you choose to publish

The ZIP contains private contact information and a résumé. Review them before making any folder or repository public. No deployment is necessary to open the private HTML preview.

A Netlify configuration is included. Use a free plan only if its current allowances fit the site. When you are ready to publish, build the project, then select just the generated `dist/` folder for manual deployment. For a connected Git repository, use the extracted project as the base directory, `npm run build` as the build command and `dist` as the publish directory. The same output works with static hosting that serves relative assets. See [Netlify’s manual deployment guide](https://docs.netlify.com/manage/projects/add-new-project/) and [build settings](https://docs.netlify.com/build/configure-builds/overview/).

After choosing a public hostname, set the social image URL in `index.html` to the absolute address of the hosted image for social crawlers. Rebuild, then verify the page, direct section URLs, model loading and the PDF link over HTTPS.

## Licences and verification

See [asset sources and licence texts](public/credits.txt). The external model pages identify their meshes as CC0. The original fish are listed separately. Grab3D supplied the turtle and clownfish. Mint and tevy supplied other models. The marble bust is by Rico Cilliers at Poly Haven. The environment textures were generated for this portfolio. React, Three.js, meshoptimizer, Lucide, Simple Icons, Manrope and Outfit have their respective notices in the credits. Brand icons identify their technologies.

The production build, single-file export and 16 automated tests passed. Chromium checks included phone and desktop layouts, WebGL 2 loading, navigation, project dialogs, the PDF download, audio decoding, graphics controls, exploration and recruiter mode. The Three.js scene was rendered at all eight depths with ANGLE. The Canvas fallback was checked with WebGL disabled. Testing used simulated viewport sizes. Physical phone speed, output through real speakers, external profile availability and every possible animal interaction remain unverified. No phone calls or messages were sent.
