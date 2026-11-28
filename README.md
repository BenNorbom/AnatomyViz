# AnatomyViz

A Windows desktop app for learning gross anatomy (bones and muscles) by **seeing and labeling it in 3D**, not by flashcards.

- **Explore:** rotate the whole body. Click any structure to identify it, then hide it, isolate it or use X-ray to peel layers. You can add your own notes, and a "Report an error" button opens a GitHub issue.
- **Guided lessons** follow a typical gross anatomy course (back, upper limb, thorax, abdomen, pelvis, lower limb, head & neck):
  - **Build-up:** the region is assembled on the skeleton one structure at a time, deepest muscle first (depth is measured from the 3D model). As each muscle fades in, its origin bones glow green and its insertion bones purple. Bones are described relative to their neighbours ("the scaphoid lies lateral to the lunate"), computed from the model in anatomical position.
  - **Quick checks** every couple of structures (find it, name it, which nerve, origin, insertion), sometimes reaching back to earlier structures for spaced retrieval.
  - **Look-alike contrasts** (teres major/minor, ECRL/ECRB, scaphoid/lunate…) side by side, then a discrimination check.
  - **Dissection finale:** name the outermost structure to peel it away, layer by layer. Also available on its own as **Dissect**.
  - Optional pin-labeling round; **Practice only** gives a fast mixed drill.
- **Key facts** for every taught muscle: origin, insertion, action and innervation. Each innervation and attachment is cross-checked against an independent source; every disagreement is reviewed by hand and logged in `src/shared/factReview.ts`, and tests block any unreviewed fact. Drills include "which nerve supplies the highlighted muscle?" questions.
- **Practice:** daily review uses spaced repetition (FSRS), graded automatically from whether you were right and how fast you answered. You can also drill any lesson or region.
- **Home:** countdown to your med-school start date, items due, mastery by region.

Skin and genital or sexual organs are intentionally not included.

## Updates

The app updates itself from GitHub Releases: new versions download in the background and a banner offers **Restart to update** (or it installs when you quit). Progress is saved first and never touched by updates.

## Progress and updates

Progress is saved to `%APPDATA%\AnatomyViz\progress.json`, with daily backups in `backups\`.

**To update:** download the new `AnatomyViz-Setup-x.y.z.exe` from Releases and run it. Installing over an old version never touches your progress. You can also export and import progress from Settings.

The installer is unsigned, so Windows SmartScreen may warn on first run. Click **More info → Run anyway**.

## Accuracy safeguards

- **Labels come from data.** Every label comes from the FMA name stored with its 3D mesh. Nothing is placed by hand.
- **Orientation and sides are checked.** The build fails unless:
  - Every paired structure has patient-left on +X.
  - The heart and kidney landmarks confirm the global left/right convention.
  - Skull, sternum, patella and heel are in their expected positions.
- **Source errors are fixed and logged.** Four left/right labels in the source data were corrected from geometry. Each is listed in `pipeline/out/report.txt`.
- **Gap-fill structures are measured.** Muscles missing from BodyParts3D 4.0 are imported from 3.0 and warped into the 4.0 body. The warp's error is measured with leave-one-out validation, and any structure above 12 mm local error is refused. In the app, these structures are labelled with their source.
- **Exclusions are tested.** Tests confirm that nothing excluded ships and that every lesson structure exists.

## Development

```
npm install
npm run dev             # run the app
npm test                # unit + content tests
npm run e2e             # Playwright end-to-end tests (drives the real Electron app)
npm run build:models    # rebuild 3D assets (needs BodyParts3D downloads in pipeline/.cache/bp3d)
npm run dist            # build the Windows installer into dist/
```

See [ATTRIBUTION.md](ATTRIBUTION.md) for data licenses.
