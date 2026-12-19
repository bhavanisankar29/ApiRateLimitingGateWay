import { Counter, Rate, Trend } from 'k6/metrics';
export const accepted = new Counter('accepted_requests');
export const rejected = new Counter('rejected_requests');
export const errors = new Counter('unexpected_errors');
export const failure = new Rate('unexpected_error_rate');
export const goodTime = new Trend('accepted_latency', true);
export const rejectTime = new Trend('rejected_latency', true);
export const directTime = new Trend('backend_latency', true);
export const headers = new Counter('header_validation_failures');
export const violations = new Counter('quota_violations');
export const incorrect = new Counter('incorrect_rejections');

