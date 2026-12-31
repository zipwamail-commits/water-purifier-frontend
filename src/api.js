export async function api(path, body, method = body ? 'POST' : 'GET') {
  const token = JSON.parse(localStorage.getItem('purifier'))?.token;
  const r = await fetch('/api/' + path, { method, body: body && JSON.stringify(body),
    headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + token } });
  const data = await r.json();
  if (r.status === 401 && token) { localStorage.removeItem('purifier'); location.reload(); }
  if (!r.ok) throw new Error(data.error);
  return data;
}
