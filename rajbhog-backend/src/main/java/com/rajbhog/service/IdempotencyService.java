package com.rajbhog.service;

import java.time.Duration;
import java.time.Instant;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;
import java.util.function.Supplier;

import org.springframework.beans.factory.ObjectProvider;
import org.springframework.data.redis.core.StringRedisTemplate;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Service;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.rajbhog.exception.OrderException;

import lombok.extern.slf4j.Slf4j;

/**
 * Ensures payment and order-placement endpoints execute at most once per client Idempotency-Key.
 * Uses Redis when available and falls back to an in-memory TTL store otherwise.
 */
@Service
@Slf4j
public class IdempotencyService {

    private static final Duration RESPONSE_TTL = Duration.ofHours(24);
    private static final Duration LOCK_TTL = Duration.ofSeconds(60);
    private static final String LOCK_MARKER = "__IN_PROGRESS__";
    private static final String REDIS_PREFIX = "rajbhog:idempotency:";

    private final ObjectProvider<StringRedisTemplate> redisTemplateProvider;
    private final ObjectMapper objectMapper;

    private record LocalEntry(String payload, Instant expiresAt) {
        boolean isExpired() {
            return Instant.now().isAfter(expiresAt);
        }
    }

    private final Map<String, LocalEntry> localStore = new ConcurrentHashMap<>();

    public IdempotencyService(
            ObjectProvider<StringRedisTemplate> redisTemplateProvider,
            ObjectProvider<ObjectMapper> objectMapperProvider) {
        this.redisTemplateProvider = redisTemplateProvider;
        this.objectMapper = objectMapperProvider.getIfAvailable(() -> new ObjectMapper().findAndRegisterModules());
    }

    public <T> T execute(
            String operation,
            String idempotencyKey,
            Class<T> responseType,
            Supplier<T> action) {

        if (idempotencyKey == null || idempotencyKey.isBlank()) {
            return action.get();
        }

        String normalizedKey = idempotencyKey.trim();
        if (normalizedKey.length() > 128) {
            throw new OrderException("Invalid Idempotency-Key header");
        }

        String scopedKey = buildScopedKey(operation, normalizedKey);
        StringRedisTemplate redis = getReachableRedis();

        if (redis != null) {
            return executeWithRedis(redis, scopedKey, responseType, action);
        }
        return executeWithLocalStore(scopedKey, responseType, action);
    }

    private <T> T executeWithRedis(
            StringRedisTemplate redis,
            String scopedKey,
            Class<T> responseType,
            Supplier<T> action) {

        String existing = redis.opsForValue().get(scopedKey);
        if (existing != null) {
            if (LOCK_MARKER.equals(existing)) {
                throw new OrderException("This payment/order is already being processed. Please wait.");
            }
            return deserialize(existing, responseType);
        }

        Boolean acquired = redis.opsForValue().setIfAbsent(scopedKey, LOCK_MARKER, LOCK_TTL);
        if (!Boolean.TRUE.equals(acquired)) {
            String retryRead = redis.opsForValue().get(scopedKey);
            if (retryRead != null && !LOCK_MARKER.equals(retryRead)) {
                return deserialize(retryRead, responseType);
            }
            throw new OrderException("This payment/order is already being processed. Please wait.");
        }

        try {
            T result = action.get();
            redis.opsForValue().set(scopedKey, serialize(result), RESPONSE_TTL);
            return result;
        } catch (RuntimeException ex) {
            redis.delete(scopedKey);
            throw ex;
        }
    }

    private <T> T executeWithLocalStore(
            String scopedKey,
            Class<T> responseType,
            Supplier<T> action) {

        cleanupExpiredLocalEntries();

        LocalEntry existing = localStore.get(scopedKey);
        if (existing != null && !existing.isExpired()) {
            if (LOCK_MARKER.equals(existing.payload())) {
                throw new OrderException("This payment/order is already being processed. Please wait.");
            }
            return deserialize(existing.payload(), responseType);
        }

        LocalEntry lockEntry = new LocalEntry(LOCK_MARKER, Instant.now().plus(LOCK_TTL));
        LocalEntry prev = localStore.putIfAbsent(scopedKey, lockEntry);
        if (prev != null && !prev.isExpired()) {
            if (!LOCK_MARKER.equals(prev.payload())) {
                return deserialize(prev.payload(), responseType);
            }
            throw new OrderException("This payment/order is already being processed. Please wait.");
        }
        if (prev != null && prev.isExpired()) {
            localStore.put(scopedKey, lockEntry);
        }

        try {
            T result = action.get();
            localStore.put(scopedKey, new LocalEntry(serialize(result), Instant.now().plus(RESPONSE_TTL)));
            return result;
        } catch (RuntimeException ex) {
            localStore.remove(scopedKey, lockEntry);
            throw ex;
        }
    }

    private void cleanupExpiredLocalEntries() {
        if (localStore.size() > 500) {
            localStore.entrySet().removeIf(entry -> entry.getValue().isExpired());
        }
    }

    private StringRedisTemplate getReachableRedis() {
        StringRedisTemplate redis = redisTemplateProvider.getIfAvailable();
        if (redis == null) {
            return null;
        }
        try {
            var factory = redis.getConnectionFactory();
            if (factory == null) {
                return null;
            }
            try (var conn = factory.getConnection()) {
                conn.ping();
            }
            return redis;
        } catch (Exception ex) {
            log.debug("Redis idempotency check fell back to in-memory store: {}", ex.getMessage());
            return null;
        }
    }

    private String buildScopedKey(String operation, String key) {
        Authentication auth = SecurityContextHolder.getContext().getAuthentication();
        String principal = (auth != null && auth.getName() != null) ? auth.getName() : "anonymous";
        return REDIS_PREFIX + principal + ":" + operation + ":" + key;
    }

    private <T> String serialize(T value) {
        try {
            return objectMapper.writeValueAsString(value);
        } catch (Exception ex) {
            throw new OrderException("Failed to serialize idempotent response");
        }
    }

    private <T> T deserialize(String json, Class<T> type) {
        try {
            return objectMapper.readValue(json, type);
        } catch (Exception ex) {
            throw new OrderException("Failed to read idempotent response");
        }
    }
}
