import json
import os
import subprocess
import tempfile
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
SCRIPT = ROOT / "evolution_api/rootfs/usr/local/bin/evolution-security-dependencies.js"


class SecurityOverrideTests(unittest.TestCase):
    def test_runtime_verification_requires_status_patch_and_removes_build_tools(self):
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp)
            handler = root / "node_modules/baileys/lib/Socket/messages-recv.js"
            handler.parent.mkdir(parents=True)
            handler.write_text("['status', handleStatus]; ws.on('CB:status', handler);")
            env = os.environ | {"EVOLUTION_APP_ROOT": str(root)}
            subprocess.run(["node", str(SCRIPT), "verify-runtime"], check=True, env=env)
            build_tool = root / "node_modules/tsx/node_modules/@esbuild/linux-x64"
            build_tool.mkdir(parents=True)
            rejected = subprocess.run(["node", str(SCRIPT), "verify-runtime"], env=env, capture_output=True, text=True)
            self.assertNotEqual(rejected.returncode, 0)
            self.assertIn("Development-only package remains", rejected.stderr)

    def test_apply_and_verify_are_pinned_to_upstream_v238(self):
        expected = {
            "node_modules/baileys": ("7.0.0-rc12", "sha512-kttfToIBUKJb5hn57GspFbtlGaOp8wwhij7F8JRtduIL6vIODL5ze7XnsQKT73QwgFOGdJYXAT01x6rz9NNijg=="),
            "node_modules/fast-xml-parser": ("5.3.5", "sha512-JeaA2Vm9ffQKp9VjvfzObuMCjUYAp5WDYhRYL5LrBPY/jUDlUtOvDfot0vKSkB9tuX885BDHjtw4fZadD95wnA=="),
            "node_modules/minio/node_modules/fast-xml-parser": ("4.5.4", "sha512-jE8ugADnYOBsu1uaoayVl1tVKAMNOXyjwvv2U6udEA2ORBhDooJDWoGxTkhd4Qn4yh59JVVt/pKXtjPwx9OguQ=="),
            "node_modules/protobufjs": ("7.5.5", "sha512-3wY1AxV+VBNW8Yypfd1yQY9pXnqTAN+KwQxL8iYm3/BjKYMNg4i0owhEe26PWDOMaIrzeeF98Lqd5NGz4omiIg=="),
            "node_modules/libsignal/node_modules/protobufjs": ("6.11.6", "sha512-k8BHqgPBOtrlougZZqF2uUk5Z7bN8f0wj+3e8M3hvtSv0NBAz4VBy5f6R5Nxq/l+i7mRFTgNZb2trxqTpHNY/A=="),
            "node_modules/proxy-addr": ("2.0.8", "sha512-5nnx0yGyVUcY6t9RnWcARWtwT9F1D8O9rt08htPvnd49W1IgZtmLkhu9WfMzQj1cFxjHIO6connUNVW5k7AVyQ=="),
            "node_modules/cross-spawn": ("7.1.0", "sha512-/PHUIV1x/hZLpJN8KmyV2aYkT8pll4RjQ59TmhwkL/9B4HdOtlBQ2pos6iB2cfVRzpGHk3HXlRa8sdVYrPjIYw=="),
        }
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp)
            package = {"name": "evolution-api", "version": "2.3.8", "dependencies": {"baileys": "7.0.0-rc.9"}}
            (root / "package.json").write_text(json.dumps(package))
            env = os.environ | {"EVOLUTION_APP_ROOT": str(root)}
            subprocess.run(["node", str(SCRIPT), "apply"], check=True, env=env)
            updated = json.loads((root / "package.json").read_text())
            self.assertEqual(updated["dependencies"]["baileys"], "7.0.0-rc12")
            self.assertEqual(updated["overrides"]["libsignal"]["protobufjs"], "6.11.6")
            self.assertIs(updated["allowScripts"]["baileys@7.0.0-rc12"], True)
            self.assertIs(updated["allowScripts"]["@scarf/scarf@1.4.0"], False)
            lock = {"packages": {"": {"version": "2.3.8"}}}
            for path, (version, integrity) in expected.items():
                lock["packages"][path] = {"version": version, "integrity": integrity}
            (root / "package-lock.json").write_text(json.dumps(lock))
            subprocess.run(["node", str(SCRIPT), "verify"], check=True, env=env)
            lock["packages"]["node_modules/baileys"]["version"] = "7.0.0-rc.9"
            (root / "package-lock.json").write_text(json.dumps(lock))
            rejected = subprocess.run(["node", str(SCRIPT), "verify"], env=env, capture_output=True, text=True)
            self.assertNotEqual(rejected.returncode, 0)


if __name__ == "__main__":
    unittest.main()
