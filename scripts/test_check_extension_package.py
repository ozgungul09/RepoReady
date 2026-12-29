import tempfile
import unittest
import warnings
from pathlib import Path
from zipfile import ZipFile

from check_extension_package import verify_archive


class TestExtensionPackage(unittest.TestCase):
    expected = {"manifest.json": b'{"version":"1.0.2"}', "scanner.js": b"test source\n"}

    def package(self, files):
        directory = tempfile.TemporaryDirectory()
        self.addCleanup(directory.cleanup)
        path = Path(directory.name) / "extension.zip"
        with ZipFile(path, "w") as archive:
            for name, contents in files:
                archive.writestr(name, contents)
        return path

    def test_exact_package_passes(self):
        self.assertEqual(verify_archive(self.package(self.expected.items()), self.expected), 2)

    def test_stale_payload_rejected(self):
        files = [("manifest.json", self.expected["manifest.json"]), ("scanner.js", b"old source\n")]
        with self.assertRaisesRegex(ValueError, "contents differ"):
            verify_archive(self.package(files), self.expected)

    def test_missing_unexpected_and_wrapped_files_rejected(self):
        for files in [
            [("manifest.json", self.expected["manifest.json"])],
            [*self.expected.items(), ("extra.txt", b"extra")],
            [("extension/" + name, data) for name, data in self.expected.items()],
        ]:
            with self.subTest(files=files), self.assertRaisesRegex(ValueError, "file list differs"):
                verify_archive(self.package(files), self.expected)

    def test_duplicate_entries_rejected(self):
        with warnings.catch_warnings():
            warnings.simplefilter("ignore", UserWarning)
            path = self.package([*self.expected.items(), ("scanner.js", b"duplicate")])
        with self.assertRaisesRegex(ValueError, "duplicate"):
            verify_archive(path, self.expected)


if __name__ == "__main__":
    unittest.main()
