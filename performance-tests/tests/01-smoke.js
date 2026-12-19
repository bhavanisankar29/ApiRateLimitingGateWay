import http from 'k6/http';
import { check } from 'k6';
import { gateway } from '../config/config.js';
import { direct, request, status, ip } from '../utils/client.js';
export const options = { vus: 1, iterations: 1,
  thresholds: {checks: ['rate==1'], unexpected_error_rate: ['rate==0']} };
export default function () {
  const id = 65001;
  const health = http.get(gateway + '/gateway/health', {timeout: '4s'});
  const before = status(id);
  const backend = direct();
  const proxy = request(id);
  const after = status(id);
  check(null, {
    'gateway UP': () => health.status === 200 && /"UP"/.test(health.body),
    'backend OK': () => backend === 200,
    'gateway forwarded': () => proxy === 200,
    'client identified': () => before.clientId === ip(id) && before.capacity === 10,
    'token consumed': () => before.availableTokens === 10 && after.availableTokens === 9,
  });
}
export { handleSummary } from '../utils/summary.js';
options.summaryTrendStats = ['avg', 'min', 'med', 'p(90)', 'p(95)', 'p(99)', 'max'];

