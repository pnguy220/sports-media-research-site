# Interactive Sports Media Research Website

## Purpose and current phase

Create a single, responsive presentation for the two researchers’ completed KINE 3324 project on Nike Basketball and Nike Soccer’s Instagram content in 2026. Use the researchers’ existing writing and findings. Implementation begins after the researchers approve this plan.

## Project layout

The site lives beside `ig_research/`, which remains the Python collector workspace. Keep private papers, original datasets, and working analysis files outside the site folder. The paths below describe the planned layout.

```text
KINE/
├── ig_research/                         existing collector and raw outputs
└── sports-media-research-site/
    ├── AGENTS.md
    ├── PROJECT_PLAN.md
    ├── src/
    │   ├── App.jsx                      shell, section navigation
    │   ├── components/                  chart, filter, and table components
    │   ├── sections/                    presentation sections
    │   ├── data/                        approved chart and explorer data
    │   └── styles/                      shared CSS
    └── public/                          approved images
```

Use React for reusable sections and interactions, Vite for local preview and the production build, Recharts for interactive charts, and CSS for layout and visual styling. Use Papa Parse for CSV input if needed during data preparation. Prefer a single page with section links and a static build. The project needs no backend, database, authentication, or paid services.

## Materials reviewed and still needed

- The Basketball main export in `ig_research/output/nikebball_all_posts.csv` has 96 distinct posts and a January 1–November 12, 2026 UTC request window. It contains shortcodes, timestamps, post URLs, media types and item counts, captions, and like and comment counts. Its historical manual-coding fields are blank. It cannot supply gender, promotional representation, athlete, or content-category values.
- The Basketball pilot contains two posts already present in the main export. Keep it outside the presentation dataset.
- Obtain both researchers’ papers, the final coded Basketball and Soccer datasets, and their summary tables or coding definitions before validating findings. Confirm the final analyzed sample sizes, per-account study dates, and which papers, images, or data may be released. The raw Basketball count alone does not establish the final analyzed sample.
- Git is available. Node.js and npm were not found on the current WSL shell’s PATH. Before implementation, set up a Node.js version supported by the chosen Vite release and use the same version for local and hosted builds.

## Data preparation and validation

1. Inventory each supplied source and agree on the analysis files. Preserve original files. Maintain an issue list that flags inconsistent counts, date windows, category definitions, and denominators with references to the affected rows or tables.
2. Identify what a row represents in each coded file. Preserve the original category labels in the audit copy and document any approved mapping across sports. Capture unavailable or unknown values separately from explicit zeros. Keep each post’s ID and any approved permalink so totals can be traced.
3. Check unique post IDs within each account, date ranges, coding completeness, duplicate athlete appearances, and the mapping between posts and athletes. If supplied data supports it, model posts and athlete appearances separately so multiple athletes can be counted without duplicating post totals. Confirm the deduplication rule and the unit used in each display.
4. Recompute counts and percentages from verified coded data. Reconcile both papers and summary tables with those results. Ask the researchers to resolve open differences before displaying affected values. For each chart, document which records are included, its numerator and denominator, and how filters treat missing data.
5. Prepare compact approved data for the charts and a separate approved field list for the explorer. Review both the derived files and the production build for material that should remain private.

## Presentation sections

| Section | Planned components and behavior |
| --- | --- |
| Research Overview | `StudyOverview` presents researcher-supplied title, authors, questions, background, verified sample sizes and dates, and approved methodology. |
| Gender Representation | `RepresentationChart` compares accounts, with sport and representation-type filters and a count/percentage switch. Visual and promotional measures depend on the coding definitions. |
| Athlete Representation | `AthleteChart` ranks athletes and supports sport and gender filters where the data permits. The chart labels its counting unit and handles posts with multiple athletes. |
| Content and Marketing | `ContentChart` presents verified content categories and compares them by sport and gender representation. |
| Data Explorer | `PostTable` supports search, sorting, and filters for approved fields, with links to original posts. |
| Engagement Trivia | One prediction card reveals the most-liked individual post across both accounts. |

Share controls such as `FilterBar`, `MetricToggle`, and a chart wrapper for labels, denominators, and empty states where they recur. Favor a sports-analytics presentation with bold type, a restrained palette, legible charts, and responsive layout. Give it an independent identity with no suggestion of Nike affiliation. Use labeled placeholders for missing text and values.

## Implementation and publication gates

1. **Organization.** Review and approve this plan and share the source materials.
2. **Data audit.** Confirm columns, units, coding rules, counts, and release permissions. Present unresolved discrepancies for researcher review.
3. **Local build.** Scaffold the approved React/Vite project, develop with `npm run dev`, and build with `npm run build`. Preview the production build on desktop and mobile. Check totals against the approved sources, combinations of filters, keyboard controls, and explorer links.
4. **Netlify.** After explicit publication approval, connect the site repository to Netlify and configure `npm run build` as the build command and `dist` as the publish directory. Review the publishable contents before connecting or deploying. Check the deployed site against the reviewed local build. [Netlify Vite guide](https://docs.netlify.com/build/frameworks/framework-setup-guides/vite/)
