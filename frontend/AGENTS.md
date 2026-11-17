<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.
<!-- LOVABLE:END -->

- Keep responsive application widths and navigation sizing in the shared shell and global layout utilities, so every mock-data module uses the same available-content-width rules.
- Inter is bundled locally (@fontsource-variable/inter) with font-display: block and preloaded in __root, so text never visibly swaps fonts after load (this caused the net income card "jump").
- Reports use shared calendar-period aggregation utilities and Asia/Kolkata calendar dates; only dated source records contribute, and missing transaction/history sources remain explicitly unavailable rather than inferred from cumulative snapshots.
- Daycare monthly attendance reports aggregate canonical care visits in a read-only helper; never recalculate bills or read class attendance records when rendering this report.
- Keep CRM screens under the pathless authenticated layout while preserving their existing root URL and module search parameters; Cloud Auth validates access before rendering.
- Use the shared logout hook for every sign-out control and one root identity-change listener; cancel and clear cached data before revoking sessions and replacing navigation with the login page.
- Local demo access uses a separate development-only, loopback-only route and session storage; never bypass the Cloud-authenticated route gate or grant demo users backend access.
- Calendar uses device-local dates and month/year-keyed queries of the shared authenticated Cloud event table with inclusive overlapping date ranges; saving invalidates month caches, selected-month loading never shows previous-month rows, and demo sessions never gain Cloud access.
- Keep demo credential checks in a dynamically loaded development-only module so production frontend bundles omit demo credentials.
- Use shared browser-local student, attendance and daycare stores for cross-module persistence; daycare sessions are the canonical linked fee records with stable fee IDs, rate snapshots, append-only payments and charge adjustments; completed attendance reconciles these same records, and Reports aggregate collections by payment date separately from care-date pending charges to avoid treating bills as income.
- Store manual daycare bills with explicit billing details in the shared fee ledger, without attendance timestamps; exclude them from attendance views/reports and include them in financial totals to prevent invented visits. <!-- Daycare automatic payment calculation. -->
- Persist student profile edits and document metadata per authenticated owner in Cloud, merging profiles by stable student ID into the existing local student store for cross-module compatibility; never bulk overwrite existing local records. Private student files use owner-prefixed paths and one metadata entry per document category, with replacement committed before old-file cleanup to prevent data loss.
