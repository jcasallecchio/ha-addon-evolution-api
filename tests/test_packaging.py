import json
import os
import subprocess
import tempfile
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]

class PackagingTests(unittest.TestCase):
    def test_manifest_and_lock_are_pinned(self):
        import yaml
        config = yaml.safe_load((ROOT / "evolution_api/config.yaml").read_text())
        lock = json.loads((ROOT / "upstream.lock").read_text())
        self.assertEqual(config["version"], "0.1.0")
        self.assertEqual(config["arch"], ["amd64"])
        self.assertEqual(lock["version"], "2.3.8")
        self.assertTrue(lock["image_index_digest"].startswith("sha256:"))
        self.assertNotIn("latest", lock["image"])

    def test_security_overrides_are_pinned_and_keep_status_patch(self):
        lock = json.loads((ROOT / "upstream.lock").read_text())
        dockerfile = (ROOT / "evolution_api/Dockerfile").read_text()
        dependency_script = (ROOT / "evolution_api/rootfs/usr/local/bin/evolution-security-dependencies.js").read_text()
        self.assertEqual(lock["security_overrides"]["baileys"]["version"], "7.0.0-rc12")
        self.assertEqual(lock["security_overrides"]["ffmpeg"], "8.1.4-r0")
        self.assertTrue(lock["security_overrides"]["npm_install_scripts"]["strict"])
        for version in ("4.5.4", "5.3.5", "6.11.6", "7.5.5", "2.0.8", "7.1.0"):
            self.assertIn(version, dependency_script)
        self.assertIn("npm prune --omit=dev", dockerfile)
        self.assertIn("-name tsx -o -name esbuild -o -name @esbuild", dockerfile)
        self.assertIn("--strict-allow-scripts", dockerfile)
        self.assertIn("CB:status", (ROOT / "evolution_api/security-overrides/baileys-7.0.0-rc12.patch").read_text())
        self.assertIn("baileys-7.0.0-rc12.patch", dockerfile)

    def test_supervisor_options_map_and_escape(self):
        opts = {"api_key":"synthetic-test-key", "server_url":"https://example.invalid", "database_provider":"mysql", "database_host":"db", "database_port":3306, "database_name":"evolution_api", "database_user":"user@local", "database_password":"p:a@ss", "cache_mode":"local", "redis_uri":"", "save_instances":True, "save_messages":True, "save_message_updates":True, "save_contacts":True, "save_chats":True, "save_historic":True, "log_level":"ERROR,WARN", "timezone":"UTC", "cors_origins":"https://ha.example.invalid", "websocket_enabled":True, "websocket_global_events":True, "webhook_enabled":True, "webhook_url":"https://hooks.example.invalid/evolution", "webhook_events":"QRCODE_UPDATED,MESSAGES_UPSERT"}
        with tempfile.TemporaryDirectory() as tmp:
            op = Path(tmp)/"options.json"; out = Path(tmp)/"env"; op.write_text(json.dumps(opts))
            env = os.environ | {"EVOLUTION_ENV_PATH":str(out)}
            subprocess.run(["node", str(ROOT/"evolution_api/rootfs/usr/local/bin/evolution-config.js"), str(op)], check=True, env=env)
            generated = out.read_text()
            self.assertIn("AUTHENTICATION_API_KEY:" + __import__("base64").b64encode(b"synthetic-test-key").decode(), generated)
            self.assertIn("DATABASE_CONNECTION_URI:" + __import__("base64").b64encode(b"mysql://user%40local:p%3Aa%40ss@db:3306/evolution_api").decode(), generated)
            decoded = {}
            for line in generated.splitlines():
                key, encoded = line.split(":", 1)
                decoded[key] = __import__("base64").b64decode(encoded).decode()
            self.assertEqual(decoded["AUTHENTICATION_API_KEY"], "synthetic-test-key")
            self.assertEqual(decoded["DATABASE_CONNECTION_URI"], "mysql://user%40local:p%3Aa%40ss@db:3306/evolution_api")
            self.assertEqual(decoded["SERVER_PORT"], "8081")
            self.assertEqual(decoded["CORS_ORIGIN"], "https://example.invalid,https://ha.example.invalid")
            self.assertEqual(decoded["WEBSOCKET_ENABLED"], "true")
            self.assertEqual(decoded["WEBSOCKET_GLOBAL_EVENTS"], "true")
            self.assertEqual(decoded["WEBHOOK_GLOBAL_ENABLED"], "true")
            self.assertEqual(decoded["WEBHOOK_GLOBAL_URL"], "https://hooks.example.invalid/evolution")
            self.assertEqual(decoded["WEBHOOK_EVENTS_QRCODE_UPDATED"], "true")
            self.assertEqual(decoded["WEBHOOK_EVENTS_MESSAGES_UPSERT"], "true")
            self.assertEqual(decoded["WEBHOOK_EVENTS_MESSAGES_DELETE"], "false")
            start_script = (ROOT / "evolution_api/rootfs/usr/local/bin/evolution-start").read_text()
            self.assertIn("IFS=':' read -r key encoded", start_script)

    def test_invalid_external_redis_is_rejected(self):
        opts = {"api_key":"key", "server_url":"http://localhost", "database_provider":"mysql", "database_host":"db", "database_port":3306, "database_name":"db", "database_user":"user", "database_password":"pass", "cache_mode":"external", "redis_uri":"not-a-uri"}
        with tempfile.TemporaryDirectory() as tmp:
            op = Path(tmp)/"options.json"; op.write_text(json.dumps(opts))
            result = subprocess.run(["node", str(ROOT/"evolution_api/rootfs/usr/local/bin/evolution-config.js"), str(op)], capture_output=True, text=True)
            self.assertNotEqual(result.returncode, 0)
            self.assertIn("requires redis://", result.stderr)

    def test_unknown_webhook_events_are_rejected(self):
        opts = {"api_key":"key", "server_url":"http://localhost", "database_provider":"mysql", "database_host":"db", "database_port":3306, "database_name":"db", "database_user":"user", "database_password":"pass", "cache_mode":"local", "webhook_events":"RUN_SHELL"}
        with tempfile.TemporaryDirectory() as tmp:
            op = Path(tmp)/"options.json"; op.write_text(json.dumps(opts))
            result = subprocess.run(["node", str(ROOT/"evolution_api/rootfs/usr/local/bin/evolution-config.js"), str(op)], capture_output=True, text=True)
            self.assertNotEqual(result.returncode, 0)
            self.assertIn("Unsupported webhook event", result.stderr)

if __name__ == "__main__": unittest.main()
