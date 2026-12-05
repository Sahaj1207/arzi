// For the screenshot scripts: review a case through the real reviewer API, signing in
// with whichever demo account may take it (see server/src/auth/accounts.js).
const ACCOUNTS = ['DEMO/0001/2026', 'DEMO/0002/2026', 'DEMO/0003/2026'];
const cookies = new Map();

async function signIn(base, number) {
  if (cookies.has(number)) return cookies.get(number);
  const r = await fetch(`${base}/api/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ number, password: `arzi-demo-${number.split('/')[1]}` }),
  });
  if (!r.ok) throw new Error(`sign-in failed for ${number}: ${r.status}`);
  const cookie = r.headers.get('set-cookie').split(';')[0];
  cookies.set(number, cookie);
  return cookie;
}

// action: 'approve' | 'request-changes'; body: { note } for changes.
export async function review(base, id, action = 'approve', body = {}) {
  for (const number of ACCOUNTS) {
    const headers = { 'Content-Type': 'application/json', Cookie: await signIn(base, number) };
    const c = await fetch(`${base}/api/advocate/items/${id}/claim`, { method: 'POST', headers, body: '{}' });
    if (!c.ok) continue;
    const item = await c.json();
    const r = await fetch(`${base}/api/advocate/items/${id}/${action}`, {
      method: 'POST',
      headers,
      body: JSON.stringify({ version: item.version?.no, ...body }),
    });
    return r.json();
  }
  throw new Error(`no demo reviewer could claim ${id}`);
}
