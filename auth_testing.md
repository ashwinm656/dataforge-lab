# Auth testing — Emergent-managed Clerk (DATAFORGE)

Preview uses Clerk's development instance. Bot protection blocks automated sign-up/password sign-in in headless browsers — expected, not a bug. Do not rewrite auth.

## Backend signed-in calls
Create a test user + session token with the dev secret key (read from the backend process env or `/app/backend/.env` inside the script — never print it):

```python
import os, json, urllib.request
def _dev_secret(name="CLERK_SECRET_KEY"):
    if os.environ.get(name): return os.environ[name]
    for line in open("/app/backend/.env"):
        if line.startswith(name + "="): return line.split("=", 1)[1].strip().strip('"')
SK = _dev_secret()
def bapi(path, body):
    req = urllib.request.Request("https://api.clerk.com/v1" + path, data=json.dumps(body).encode(), method="POST",
        headers={"Authorization": "Bearer " + SK, "Content-Type": "application/json", "User-Agent": "emergent-test"})
    return json.load(urllib.request.urlopen(req))
user = bapi("/users", {"email_address": ["operator+clerk_test@example.com"], "password": "Test-pass-12345!", "skip_password_checks": True})
session = bapi("/sessions", {"user_id": user["id"]})
token = bapi(f"/sessions/{session['id']}/tokens", {"expires_in_seconds": 600})["jwt"]
# curl -H "Authorization: Bearer $token" http://localhost:8001/api/factory/config → 200 ; without → 401
```
If the user already exists, list it: GET https://api.clerk.com/v1/users?email_address=operator%2Bclerk_test%40example.com

## UI signed-in screens
Create a sign-in ticket, open `<preview_url>/sign-in`, wait for `window.Clerk?.loaded`, then in page JS:
```js
const si = await window.Clerk.client.signIn.create({strategy: "ticket", ticket});
await window.Clerk.setActive({session: si.createdSessionId});
```
`ticket = bapi("/sign_in_tokens", {"user_id": user["id"], "expires_in_seconds": 600})["token"]`

`+clerk_test` emails always get verification code `424242`.

## Verify
- Protected API → 401 without token, 200 with token.
- Signed-in UI renders; sign-out returns to /sign-in.
- Dark UI: sign-in page and user menu text readable.
