import os
import time
import urllib.error
import urllib.request

base = os.environ.get("API_URL", "http://127.0.0.1:8080")
key = os.environ["API_KEY"]


def request(path, api_key=None):
    headers = {}
    if api_key is not None:
        headers["apikey"] = api_key
    req = urllib.request.Request(base + path, headers=headers)
    try:
        with urllib.request.urlopen(req, timeout=5) as response:
            return response.status, response.read(1024 * 128)
    except urllib.error.HTTPError as exc:
        return exc.code, exc.read(4096)


end = time.time() + 120
while time.time() < end:
    try:
        status, _ = request("/")
        if status == 200:
            break
    except Exception:
        pass
    time.sleep(3)
else:
    raise SystemExit("Manager did not become ready within two minutes")

manager_status, manager_body = request("/manager")
if manager_status != 200:
    slash_status, _ = request("/manager/")
    raise SystemExit(f"Manager routes returned HTTP {manager_status} (/manager) and {slash_status} (/manager/)")
assert b"<html" in manager_body.lower() or b"<!doctype" in manager_body.lower(), "Manager response was not HTML"

unauth_status, _ = request("/instance/fetchInstances")
assert unauth_status in (401, 403), f"Unauthenticated API request returned HTTP {unauth_status}"

auth_status, _ = request("/instance/fetchInstances", key)
assert auth_status == 200, f"Authenticated API request returned HTTP {auth_status}"
print("API readiness, Manager HTML, API key enforcement, and authenticated API request passed")
