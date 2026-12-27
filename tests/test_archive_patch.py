import hashlib
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]


class ArchivePatchTests(unittest.TestCase):
    def test_pinned_patch(self):
        patch = ROOT / "evolution_api/archive-patches/evolution-2.3.8-archive-r3.patch"
        self.assertEqual(hashlib.sha256(patch.read_bytes()).hexdigest(),
                         "438fd925138cc5029a721a70066fc005d06148b18d5cb86742c8dbea36b3175e")
        dockerfile = (ROOT / "evolution_api/Dockerfile").read_text()
        self.assertIn("git apply --check /tmp/archive.patch", dockerfile)
        self.assertIn("182c255ae351ff31043d7d6b872799b809338c42", dockerfile)

    def test_archive_provenance_is_restricted(self):
        patch = (ROOT / 'evolution_api/archive-patches/evolution-2.3.8-archive-r3.patch').read_text()
        baileys = (ROOT / 'evolution_api/security-overrides/baileys-7.0.0-rc12.patch').read_text()
        self.assertIn('appStateArchiveObservation', patch)
        self.assertIn('archiveSyncValue: isArchived', baileys)
        self.assertIn("isInitialSync ? 'initial' : 'app-state'", baileys)
