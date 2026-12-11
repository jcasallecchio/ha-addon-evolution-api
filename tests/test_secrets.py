import re
import subprocess
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
PATTERNS = [
    re.compile(r"-----BEGIN (?:RSA |EC |OPENSSH )?PRIVATE KEY-----"),
    re.compile(r"\bAKIA[0-9A-Z]{16}\b"),
    re.compile(r"\bgh[pousr]_[A-Za-z0-9]{30,}\b"),
    re.compile(r"\bxox[baprs]-[A-Za-z0-9-]{20,}\b"),
    re.compile(r"\bsk-(?:proj-)?[A-Za-z0-9_-]{30,}\b"),
]


class SecretScanTests(unittest.TestCase):
    def test_tracked_text_files_have_no_common_secret_formats(self):
        files = subprocess.run(
            ["git", "ls-files", "-z"], cwd=ROOT, check=True, capture_output=True
        ).stdout.split(b"\0")
        findings = []
        for raw_path in filter(None, files):
            path = ROOT / raw_path.decode("utf-8")
            try:
                content = path.read_text(encoding="utf-8")
            except (UnicodeDecodeError, OSError):
                continue
            if any(pattern.search(content) for pattern in PATTERNS):
                findings.append(path.relative_to(ROOT).as_posix())
        self.assertEqual(findings, [], f"Potential secret format detected in: {findings}")


if __name__ == "__main__":
    unittest.main()
