package com.application.apiratelimiter.service;

public record RateLimitResult(boolean allowed, long remainingTokens) {}
