export function integer(key, fallback, max = 60000) {
  const n = Number(__ENV[key] || fallback);
  if (!Number.isInteger(n) || n < 1 || n > max) throw Error(key + ' must be 1..' + max);
  return n;
}
export const gateway = __ENV.GATEWAY_URL || 'http://127.0.0.1:8080';
export const backend = __ENV.BACKEND_URL || 'http://127.0.0.1:8081';
export const rate = integer('TARGET_RPS', 10, 20000);
export const duration = __ENV.DURATION || '30s';
export const clients = integer('CLIENTS', 2 * rate);
export const users = integer('USERS', 10);
export const capacity = 10; // Default project policy, refill 1 token/s
export const maxVUs = integer('MAX_VUS', 100);
export function arrival(rps, fn, startTime = '0s') {
  return {
    executor: 'constant-arrival-rate', exec: fn, rate: rps, timeUnit: '1s',
    duration, startTime, gracefulStop: '5s',
    preAllocatedVUs: Math.min(maxVUs, Math.max(5, Math.ceil(rps / 5))), maxVUs,
  };
}
export function settings(scenarios, accepted = true, open = true) {
  const thresholds = { unexpected_error_rate: ['rate<0.001'] };
  if (accepted) thresholds.accepted_latency = ['p(95)<50', 'p(99)<100'];
  if (open) thresholds.dropped_iterations = ['count==0'];
  return { scenarios, thresholds };
}

