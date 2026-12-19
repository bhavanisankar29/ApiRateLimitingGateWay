import http from 'k6/http';
import exec from 'k6/execution';
import { gateway, backend, clients, capacity } from '../config/config.js';
import * as m from './metrics.js';

const expected = http.expectedStatuses(200, 429);
export function ip(id) {
  if (id < 0 || id >= 65536) throw Error('Client index out of range');
  return '10.77.' + Math.floor(id / 256) + '.' + id % 256;
}
export function nextClient() {
  return exec.scenario.iterationInTest % clients;
}
export function params(id, group) {
  return { headers: { 'X-Forwarded-For': ip(id) }, timeout: '4s', redirects: 0,
    tags: { group_name: group }, responseCallback: expected };
}
export function status(id) {
  const r = http.get(gateway + '/gateway/rate-limit/status', params(id, 'status'));
  try { return r.json(); } catch (_) { return {}; }
}
export function record(r, group, allow429 = false) {
  const tags = { group_name: group };
  const ok = r.status === 200 && /"path"\s*:\s*"\/test"/.test(r.body);
  const limited = r.status === 429;
  const direct = group === 'direct';
  const h = r.headers;
  const remaining = Number(h['X-Ratelimit-Remaining']);
  const badHeaders = !direct && (ok || limited) && (
    Number(h['X-Ratelimit-Limit']) !== capacity ||
    !Number.isInteger(remaining) || remaining < 0 || remaining > capacity ||
    (limited && h['Retry-After'] !== '1'));
  const bad = !(ok || (allow429 && limited)) || badHeaders;
  m.headers.add(Number(badHeaders), tags);
  m.failure.add(bad, tags);
  m.errors.add(Number(bad), tags);
  if (direct) {
    if (ok) m.directTime.add(r.timings.duration, tags);
  } else {
    m.accepted.add(Number(ok), tags);
    m.rejected.add(Number(limited), tags);
    if (ok) m.goodTime.add(r.timings.duration, tags);
    if (limited) m.rejectTime.add(r.timings.duration, tags);
    if (!allow429) m.incorrect.add(Number(limited), tags);
  }
  return r.status;
}
export function request(id, group = 'normal', allow429 = false) {
  return record(http.get(gateway + '/api/test', params(id, group)), group, allow429);
}
export function direct() {
  return record(http.get(backend + '/test', {timeout: '4s', redirects: 0}), 'direct');
}

