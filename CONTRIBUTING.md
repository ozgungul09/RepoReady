# Contributing to RepoReady

New to open source? You do not have to write code to help. [Share a short result from your first scan](https://github.com/ozgungul09/RepoReady/issues/2), or browse [good first issues](https://github.com/ozgungul09/RepoReady/issues?q=is%3Aissue+is%3Aopen+label%3A%22good+first+issue%22). Check the comments and open pull requests before picking a task; tell us which one you are working on so others do not duplicate it.

Start with a small reproducible problem. Search existing issues first. Include a public example or a few fictional paths and the expected result. Keep private paths and access tokens out of reports.

Keep each PR focused on one task. Start from the latest upstream main, preserve existing behavior and avoid unrelated reformatting. Share test results and screenshots or a concise before/after comparison when relevant.

1. Fork the project, clone your fork and create a branch.
2. For a scanner change, add a failing example to scanner.test.js. Run `node --test` with Node 24.
3. Edit scanner.js for detection, app.js for behavior, or index.html and style.css for presentation.
4. Run the tests again. Open index.html and check the sample, filters, download, keyboard navigation and a narrow screen in both themes.
5. Open a pull request describing the change, test results and any new false positives. Include a screenshot for a visual change.

Keep checks understandable, avoid unnecessary dependencies and never execute code from scanned projects.

## Release checks

Compare octocat/Hello-World with a second public repository. Check README hints, each template, the badge link, history after reload and clearing history. Check narrow screens for horizontal scrolling. Use fictional filenames when reporting private project issues.

If you change a Chrome extension file, rebuild `RepoReady-Chrome.zip` from the files inside `extension/` without an enclosing folder, and commit the source and ZIP together. CI compares every archive file with Git HEAD and rejects stale, missing, extra or duplicate files. With Python 3.9+ installed, you can run `python3 scripts/check_extension_package.py` after committing the update to check the same bytes locally.
