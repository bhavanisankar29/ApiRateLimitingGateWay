import http from 'k6/http';
import { check, sleep } from 'k6';
import { capacity, gateway, integer } from '../config/config.js';
import { params, record, request, status } from '../utils/client.js';
import { violations, incorrect } from '../utils/metrics.js';
const count = integer('BURST', 20, 100);
if (count <= capacity) throw Error('BURST must exceed 10');
export const options = { vus: 1, iterations: 1, batch: count, batchPerHost: count,
  thresholds: {checks: ['rate==1'], unexpected_error_rate: ['rate==0'],
    quota_violations: ['count==0'], incorrect_rejections: ['count==0']} };
function burst(id, parallel) {
  const group = parallel ? 'parallel' : 'sequential';
  const start = Date.now();
  const codes = parallel
    ? http.batch(Array.from({length: count}, () =>
        ['GET', gateway + '/api/test', null, params(id, group)]))
      .map(r => record(r, group, true))
    : Array.from({length: 15}, () => request(id, group, true));
  const ms = Date.now() - start;
  const ok = codes.filter(c => c === 200).length;
  const blocked = codes.filter(c => c === 429).length;
  const other = codes.length - ok - blocked;
  console.log(group + ': 200=' + ok + ' 429=' + blocked + ' other=' + other + ' ms=' + ms);
  check(ms, { [group + ' completed before refill']: t => t < 1000 });
  if (ms >= 1000) return;
  violations.add(Math.max(0, ok - capacity));
  incorrect.add(Math.max(0, blocked - (codes.length - capacity)));
  check(ok, { [group + ' exact distribution']: n => n === capacity && other === 0 });
}
export default function () {
  // Use previously unused identities for a known refill clock.
  const base = integer('BASE_ID', 61000 + 3 * Math.floor(Math.random() * 1200), 64996);
  burst(base, false);
  check(request(base + 1), {'independent bucket': n => n === 200});
  sleep(3.05);
  const tokens = status(base).availableTokens;
  check(tokens, {'three tokens restored': n => n === 3});
  burst(base + 2, true);
}
export { handleSummary } from '../utils/summary.js';
options.summaryTrendStats = ['avg', 'min', 'med', 'p(90)', 'p(95)', 'p(99)', 'max'];

