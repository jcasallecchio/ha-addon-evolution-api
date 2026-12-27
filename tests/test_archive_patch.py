import hashlib
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]


class ArchivePatchTests(unittest.TestCase):
    def test_pinned_patch(self):
        patch = ROOT / "evolution_api/archive-patches/evolution-2.3.8-archive-r2.patch"
        self.assertEqual(hashlib.sha256(patch.read_bytes()).hexdigest(),
                         "383cad365f24e62f31d553cd306cddda7b97995d55a7dd6e2fa20841d9442375")
        dockerfile = (ROOT / "evolution_api/Dockerfile").read_text()
        self.assertIn("git apply --check /tmp/archive.patch", dockerfile)
        self.assertIn("182c255ae351ff31043d7d6b872799b809338c42", dockerfile)
