# RepoReady

**Find filenames that collide on another developer’s machine and spot missing setup instructions before your first pull request.** RepoReady checks public GitHub repositories without a login. You can also test paths locally in your browser.

[Scan a repository](https://ozgungul09.github.io/RepoReady/) · [Check a README draft](https://ozgungul09.github.io/RepoReady/readme-checker.html) · [Add the GitHub Action](#github-action) · [GitHub Marketplace](https://github.com/marketplace/actions/repoready-repository-checklist)

## Try a filename collision in 30 seconds

Open the [filename checker](https://ozgungul09.github.io/RepoReady/filename-checker.html), paste these fictional paths and select **Check paths**.

```text
docs/Guide.md
docs/guide.md
```

Git can track both paths, but a case-insensitive filesystem can treat them as the same file. A contributor may see only one guide after checkout.

Change the second line to `docs/setup.md` and check again. The collision disappears. In a real project, rename the second file on a case-sensitive checkout with `git mv docs/guide.md docs/setup.md`. Update links such as `[Setup](docs/guide.md)` to `[Setup](docs/setup.md)` and check that links to `docs/Guide.md` still open the original guide.

**Did this catch a real problem or flag something harmless?** [Share one example](https://github.com/ozgungul09/RepoReady/issues/2) with the warning, what you expected and what you changed. An anonymised example is fine.

[Try Hello-World](https://ozgungul09.github.io/RepoReady/?repo=octocat%2FHello-World) → select **Scan repository**, then compare with `ozgungul09/RepoReady`. The score covers six path checks. README hints are separate.

[Check a profile](https://ozgungul09.github.io/RepoReady/profile.html) · [Opt-in leaderboard](https://ozgungul09.github.io/RepoReady/leaderboard.html) · [Install for Chrome](https://ozgungul09.github.io/RepoReady/chrome-extension.html) · [Release checklist](https://ozgungul09.github.io/RepoReady/open-source-checklist.html) · [Check filenames](https://ozgungul09.github.io/RepoReady/filename-checker.html)

[Choose a good first issue](https://github.com/ozgungul09/RepoReady/issues?q=is%3Aissue+is%3Aopen+label%3A%22good+first+issue%22) · [Contribution guide](CONTRIBUTING.md)

## Check a draft before pushing

[Open the README checker](https://ozgungul09.github.io/RepoReady/readme-checker.html) and load the example. Add a `## Setup` heading to see the empty-heading warning. Add a link to a setup guide for a partial match, or describe the requirements and steps for a likely match. If no setup section or instructions are detected, a Markdown link to CONTRIBUTING.md can suggest where to look next without changing the score. Watch the hints change as you type. RepoReady keeps the draft in the tab and leaves your scan history untouched. It never follows documentation links or verifies that the steps work.

After a live scan, **Copy rescan link** gives a teammate a link with just the public repository name. They choose when to scan the current version. To preserve today's results, download the report instead.

## GitHub Action

Automatically repeat RepoReady's six path checks and separate README hints on pull requests. The current release is [v0.3.4](https://github.com/ozgungul09/RepoReady/releases/tag/v0.3.4), also available in the [GitHub Marketplace](https://github.com/marketplace/actions/repoready-repository-checklist). No paid service or API token is needed by the Action itself.

### Try it on one pull request

[Preview the job summary](https://github.com/ozgungul09/RepoReady/actions/runs/52557281307) or [see how two commits scored 100/100 but received different setup hints](https://github.com/ozgungul09/RepoReady/issues/23). The six path checks can pass even when a README has an empty setup section. Setup hints identify the recognised heading and original README line, or the fallback text or contributor-guide link that produced the result. The hint does not run commands or paste arbitrary README content into the job summary.

To try it before merging, add the workflow below on a branch in a repository you maintain and open a pull request. If your Actions policy allows the run, open its **Summary** and compare one hint with the actual files. [Tell us which warning you would keep, change or remove](https://github.com/ozgungul09/RepoReady/issues/23). A sentence is enough. No need to merge the trial or share private logs.

### Add it to your project

1. In your GitHub repository with Actions enabled, create `.github/workflows/repoready.yml`.
2. Copy the YAML below, or [download the ready-to-use advisory workflow](https://raw.githubusercontent.com/ozgungul09/RepoReady/main/repoready-advisory.yml). The example pins both actions to the reviewed commits; the RepoReady pin is the v0.3.4 release.
3. Commit the workflow to your default branch. Open or update a pull request to run it, or go to **Actions → RepoReady → Run workflow** for a manual check.
4. Open the workflow run's **Summary** tab, review the path checks and README hints, and try fixing one item.

```yaml
name: RepoReady
on: [pull_request, workflow_dispatch]
permissions:
  contents: read
jobs:
  review:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@3d3c42e5aac5ba805825da76410c181273ba90b1 # v7.0.1
        with:
          persist-credentials: false
      - uses: ozgungul09/RepoReady@f66e5a58fe9ffb802658e5e413d99fd7274f121c # v0.3.4
        id: readiness
```

This is an **advisory** check. Missing items do not fail the workflow, although an actual execution error can. The `score` and `missing` outputs let you set your own thresholds. The workflow uses read-only repository permissions and disables checkout credential persistence; the Action reads the checked-out Git HEAD, ignores uncommitted files, and skips README symlinks and blobs over 512,000 bytes. It makes no GitHub API calls and runs no project scripts. GitHub still runs the workflow on its runner.

### See an example result

In our [29 December 2026 maintainer smoke-test run](https://github.com/ozgungul09/RepoReady/actions/runs/52544221433), the published Action checked RepoReady itself and returned **100/100**, **0 missing** path checks. The README Setup hint read: “Likely setup instructions found. Test them from a fresh checkout.” This is our own integration test, not an independent user report or a guarantee of code quality.

You can run the same entry point locally in a clone of RepoReady with Git and Node 24: `node action.js`.

## Automatic badge

Want a badge that updates after pushes? [Download the workflow](https://raw.githubusercontent.com/ozgungul09/RepoReady/main/repoready.yml) and save it as `.github/workflows/repoready.yml` in a public project. Use this in place of the advisory example above. The workflow has read-only permissions. It runs on the default branch and fails if any of the six path checks need attention. It can also fail for workflow errors. Open the job summary for the numeric score.

After the first push, scan your project in [RepoReady](https://ozgungul09.github.io/RepoReady/), select **Automatic pass/fail badge** in the Markdown toolkit and paste the generated line into your README. Click the badge to inspect its runs. For a dated numeric image instead, choose **Save scorecard PNG**. It shows the repository name and six results without paths or README text.

## Try a one-minute review

1. Choose **Try a sample**. The example scores 67/100 because it passes four of six checks.
2. Select **Review first issue** to see how to add a contribution guide.
3. Enter `octocat/Hello-World` or a public GitHub repository URL and select **Scan repository**.
4. Select **Download report**. Open the .md file in any text editor.

## How the checks work

- **README review** looks for a descriptive line and English phrases about setup, usage and contributions. Setup also recognizes Turkish headings such as `## Kurulum`, `## Kurulum Ve Kullanım` and `## Başlarken`. Empty setup headings do not count, links to separate documentation are partial, and likely instructions count as a match. Fenced examples outside setup and HTML comments are ignored. This is a heuristic, separate from the six file/path checks; it cannot establish whether the instructions or links work.
- **Markdown toolkit** generates missing sections, a contribution guide and a project-specific checklist. Edit placeholders before publishing. If the README could not be read, check the existing file before using the starter.
- **Score badges** use Shields.io. Select the badge after a live scan and paste the Markdown into your README. Regenerate after changes. Each image is a dated snapshot, and the link pre-fills a new scan.
- **Comparison and history** let you compare a second repository or a saved result. Pick a recent project to scan it again. Clear history removes the local list.
- **Cross-platform checks** flag forbidden names, case and normalized Unicode collisions, long names and legacy Windows path lengths. Up to ten examples are shown. Filesystem rules vary.

## What the score means

Every check has equal weight. We round the percentage of passed checks to the nearest whole number.

| Check | Evidence |
| --- | --- |
| Project overview | README at the root, in docs or .github |
| License file | LICENSE, LICENCE or COPYING at the root |
| Contribution guide | CONTRIBUTING at the root, in docs or .github |
| Test files | Common test directories or test filename patterns |
| GitHub workflows | A YAML file in .github/workflows |
| Cross-platform paths | No detected naming, collision or length warning |

A score of 100 cannot tell you whether tests pass, documentation is useful or a license fits your needs. Custom layouts, third-party files and unusual naming conventions can give misleading results. This tool does not assess eligibility for any grant.

## Run locally

Download and extract the source archive. Open index.html in a modern browser with sharing.js, draft.js, app.js, scanner.js, style.css and logo.svg beside it. The sample works offline. Run `node --test` with Node 24 for automated checks.

## Data and limits

The browser requests the default branch file tree directly from api.github.com. When a README is found, its public text is requested by blob ID for local analysis. Symlinks and READMEs above 512,000 bytes are skipped. Scanned code is never executed. GitHub receives the repository name and standard request information. The app stores your theme preference and the last 12 successful primary scan summaries in browser storage (name, date, score, passed checks and README hint count). No README text is saved. Each live scan can consume two GitHub API requests. Large truncated trees are rejected. If GitHub limits requests, wait and retry or use the sample.

## Help improve the checks

[Tell us what happened on your first scan](https://github.com/ozgungul09/RepoReady/issues/2). A sentence about a useful or inaccurate result is enough. No need to share your repository.

Found a real project where the report is wrong? Share a public example or a minimal set of filenames in an issue. See the [contributor guide](CONTRIBUTING.md). Released under the [MIT license](LICENSE).

## Discovery and privacy

The profile analyser checks public details and up to 30 recently updated repositories. The leaderboard lists only projects whose maintainers opt in. A reviewer confirms maintainer status before editing the entrants list in leaderboard.js. Never publish search history. Remove entries on request.

The Chrome ZIP is an unpacked Manifest V3 extension. Extract it and load the directory at chrome://extensions in Developer mode. Open a public GitHub repository, click the extension and choose Scan. Source is in extension/. Keep the packaged scanner aligned with scanner.js, with credentials omitted on GitHub requests. Rebuild the ZIP from the contents of extension/ without an enclosing folder.

Optional counts are disabled by default. See [analytics setup](ANALYTICS.md). The public [sitemap](https://ozgungul09.github.io/RepoReady/sitemap.xml) contains the canonical tool pages.
