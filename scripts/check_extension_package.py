"""Compare the distributed Chrome ZIP with the extension files in Git HEAD."""
from pathlib import Path
import subprocess
import sys
from zipfile import ZipFile, BadZipFile


def tracked_extension(root):
    def git(*args):
        return subprocess.check_output(["git", "-C", str(root), *args])

    paths = git("ls-tree", "-r", "-z", "--name-only", "HEAD", "--", "extension/").decode("utf-8").split("\0")
    return {path.removeprefix("extension/"): git("cat-file", "blob", "HEAD:" + path)
            for path in paths if path}


def verify_archive(archive_path, expected):
    if not expected:
        raise ValueError("No tracked extension files found")
    with ZipFile(archive_path) as archive:
        names = [entry.filename for entry in archive.infolist() if not entry.is_dir()]
        if len(names) != len(set(names)):
            raise ValueError("ZIP contains duplicate file entries")
        missing = sorted(expected.keys() - set(names))
        unexpected = sorted(set(names) - expected.keys())
        if missing or unexpected:
            raise ValueError(f"ZIP file list differs: missing={missing}, unexpected={unexpected}")
        for name, contents in expected.items():
            if archive.read(name) != contents:
                raise ValueError(f"ZIP contents differ from extension/{name}")
    return len(expected)


if __name__ == "__main__":
    root = Path(__file__).resolve().parents[1]
    try:
        count = verify_archive(root / "RepoReady-Chrome.zip", tracked_extension(root))
    except (OSError, BadZipFile, ValueError, subprocess.CalledProcessError) as error:
        sys.exit(f"Extension package validation failed: {error}")
    print(f"Extension ZIP matches all {count} tracked files exactly.")
