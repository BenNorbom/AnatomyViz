# AnatomyViz

A Windows desktop app for learning gross anatomy (bones and muscles) by **seeing and labeling it in 3D**, not by flashcards.

- **Explore:** rotate the whole body. Click any structure to identify it, then hide it, isolate it or use X-ray to peel layers. You can add your own notes, and a "Report an error" button opens a GitHub issue.
- **Lessons** follow a typical gross anatomy course: back, upper limb, thorax, abdomen, pelvis (bones and walls), lower limb, then head and neck. Each lesson has two parts:
  - A guided 3D tour of the lesson's structures.
  - A drill on all of them:
    - **Find it:** click the named structure.
    - **Name it:** type the name of the highlighted structure. Matching is strict: it tolerates typos, but "teres minor" never counts for "teres major".
    - **Pin labeling:** drag names onto numbered pins.
- **Key facts** for every taught muscle: origin, insertion, action and innervation. Each innervation and attachment is cross-checked against an independent source; every disagreement is reviewed by hand and logged in `src/shared/factReview.ts`, and tests block any unreviewed fact. Drills include "which nerve supplies the highlighted muscle?" questions.
- **Practice:** daily review uses spaced repetition (FSRS), graded automatically from whether you were right and how fast you answered. You can also drill any lesson or region.
- **Home:** countdown to your med-school start date, items due, mastery by region.

Skin and genital or sexual organs are intentionally not included.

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
