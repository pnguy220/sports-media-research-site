# Gender Representation in Nike Basketball and Soccer

Local React presentation for the KINE 3324 final project.

## Run locally

Use Node.js 24 and npm. In a WSL terminal opened in this folder, run:

```bash
npm ci
npm run dev
```

Open the local address printed by Vite. Use `npm run build` to generate a static build in `dist/` and `npm run preview` to inspect that build locally.

## Chart inputs

`src/study.json` contains aggregate counts derived from the coded workbook after applying the reviewed changes in `data/coding-overrides.json`. The correction log identifies posts by shortcode and records the original Excel row for reference. Use the corrected rows for any future tables, filtering, or derived statistics.

To regenerate the aggregates from the original workbook with Python 3:

```bash
python3 scripts/build_study.py ../research-materials/nikebball_soccer_all_posts.xlsx
```

For percentages, each category count is divided by all coded posts for that account (96 Basketball or 101 Soccer). The content chart counts the workbook’s content focus categories. `None` and `Unknown` are distinct.

## Research feed

The feed includes gender prediction cards, Basketball and Soccer athlete tallies, and a single most-liked-post quiz across all 197 posts. Athlete questions use searchable lists of individual names checked against the coded samples. Answer a question or use **Skip to results** to reveal its finding and add it to the recap. Name tallies count each listed athlete once per post, including posts with multiple names. The dataset does not identify which named people appeared visually in every post. The likes quiz uses the highest recorded like count for an individual post.

## Quiz images

Keep image paths and opening-post details in `src/quiz-media.json`. Put images under `public/` for local preview and use browser paths such as `/images/opening-post.png`. The opening card asks readers to choose the visual and promotional gender codes and reveals the researchers’ answer from `explanation`. It uses `src` and `alt`, with optional `url` and `account` for attribution. Map names in `athletePhotos` to approved portrait paths, using the exact labels shown in the quiz. Names without photos appear with initials.

## Data explorer

The explorer includes 197 corrected post-level records generated into `src/posts.json` by the same workbook script. Search by names, categories, or post ID. Filter by sport, visual gender, promotional gender, content focus, or format. Select a column heading to sort, or open an original Instagram post from the last column.

The explorer includes only its displayed fields and cleaned post links. Obtain publication approval for these fields before uploading the site or sharing a deployment preview.
