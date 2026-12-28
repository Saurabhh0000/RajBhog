package com.rajbhog.config;

import java.time.Duration;
import java.util.HashMap;
import java.util.Map;

import org.springframework.beans.factory.ObjectProvider;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.cache.Cache;
import org.springframework.cache.CacheManager;
import org.springframework.cache.annotation.CachingConfigurer;
import org.springframework.cache.annotation.EnableCaching;
import org.springframework.cache.concurrent.ConcurrentMapCacheManager;
import org.springframework.cache.interceptor.CacheErrorHandler;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.data.redis.cache.RedisCacheConfiguration;
import org.springframework.data.redis.cache.RedisCacheManager;
import org.springframework.data.redis.connection.RedisConnectionFactory;
import org.springframework.data.redis.serializer.GenericJackson2JsonRedisSerializer;
import org.springframework.data.redis.serializer.RedisSerializationContext;

import com.fasterxml.jackson.annotation.JsonTypeInfo;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.fasterxml.jackson.databind.SerializationFeature;
import com.fasterxml.jackson.databind.jsontype.impl.LaissezFaireSubTypeValidator;
import com.fasterxml.jackson.datatype.jsr310.JavaTimeModule;

import lombok.extern.slf4j.Slf4j;

@Slf4j
@Configuration
@EnableCaching
public class CacheConfig implements CachingConfigurer {

    public static final String CACHE_CATEGORIES = "categories";
    public static final String CACHE_PRODUCTS_BY_CATEGORY = "products_by_category";
    public static final String CACHE_PRODUCT_BY_SLUG = "product_by_slug";
    public static final String CACHE_VARIANTS_BY_PRODUCT = "variants_by_product";
    public static final String CACHE_PUBLIC_SETTINGS = "public_settings";
    public static final String CACHE_PUBLIC_STORE_REVIEWS = "public_store_reviews";

    @Value("${spring.data.redis.url:}")
    private String redisUrl;

    @Value("${spring.data.redis.host:}")
    private String redisHost;

    @Bean
    public CacheManager cacheManager(ObjectProvider<RedisConnectionFactory> factoryProvider) {
        RedisConnectionFactory factory = factoryProvider.getIfAvailable();

        if (factory != null && isRedisReachable(factory)) {
            log.info("Initializing RedisCacheManager for RAJBHOG catalog & settings caches");
            ObjectMapper mapper = new ObjectMapper();
            mapper.registerModule(new JavaTimeModule());
            mapper.disable(SerializationFeature.WRITE_DATES_AS_TIMESTAMPS);
            mapper.activateDefaultTyping(
                    LaissezFaireSubTypeValidator.instance,
                    ObjectMapper.DefaultTyping.NON_FINAL,
                    JsonTypeInfo.As.PROPERTY
            );

            GenericJackson2JsonRedisSerializer serializer =
                    new GenericJackson2JsonRedisSerializer(mapper);

            RedisCacheConfiguration baseConfig = RedisCacheConfiguration.defaultCacheConfig()
                    .entryTtl(Duration.ofMinutes(5))
                    .disableCachingNullValues()
                    .serializeValuesWith(
                            RedisSerializationContext.SerializationPair.fromSerializer(serializer)
                    );

            Map<String, RedisCacheConfiguration> perCache = new HashMap<>();
            perCache.put(CACHE_CATEGORIES, baseConfig.entryTtl(Duration.ofMinutes(10)));
            perCache.put(CACHE_PRODUCTS_BY_CATEGORY, baseConfig.entryTtl(Duration.ofMinutes(5)));
            perCache.put(CACHE_PRODUCT_BY_SLUG, baseConfig.entryTtl(Duration.ofMinutes(5)));
            perCache.put(CACHE_VARIANTS_BY_PRODUCT, baseConfig.entryTtl(Duration.ofMinutes(3)));
            perCache.put(CACHE_PUBLIC_SETTINGS, baseConfig.entryTtl(Duration.ofMinutes(1)));
            perCache.put(CACHE_PUBLIC_STORE_REVIEWS, baseConfig.entryTtl(Duration.ofMinutes(5)));

            return RedisCacheManager.builder(factory)
                    .cacheDefaults(baseConfig)
                    .withInitialCacheConfigurations(perCache)
                    .build();
        }

        log.warn("Redis unavailable or not configured; falling back to in-memory ConcurrentMapCacheManager");
        return new ConcurrentMapCacheManager(
                CACHE_CATEGORIES,
                CACHE_PRODUCTS_BY_CATEGORY,
                CACHE_PRODUCT_BY_SLUG,
                CACHE_VARIANTS_BY_PRODUCT,
                CACHE_PUBLIC_SETTINGS,
                CACHE_PUBLIC_STORE_REVIEWS
        );
    }

    private boolean isRedisReachable(RedisConnectionFactory factory) {
        if ((redisUrl == null || redisUrl.isBlank()) && (redisHost == null || redisHost.isBlank())) {
            return false;
        }
        try (var conn = factory.getConnection()) {
            String pong = conn.ping();
            return "PONG".equalsIgnoreCase(pong);
        } catch (Exception ex) {
            log.warn("Redis ping failed ({}); using in-memory cache fallback", ex.getMessage());
            return false;
        }
    }

    @Override
    public CacheErrorHandler errorHandler() {
        return new CacheErrorHandler() {
            @Override
            public void handleCacheGetError(RuntimeException exception, Cache cache, Object key) {
                log.warn("Cache GET error on [{}] key [{}]: {}", cache.getName(), key, exception.getMessage());
            }

            @Override
            public void handleCachePutError(RuntimeException exception, Cache cache, Object key, Object value) {
                log.warn("Cache PUT error on [{}] key [{}]: {}", cache.getName(), key, exception.getMessage());
            }

            @Override
            public void handleCacheEvictError(RuntimeException exception, Cache cache, Object key) {
                log.warn("Cache EVICT error on [{}] key [{}]: {}", cache.getName(), key, exception.getMessage());
            }

            @Override
            public void handleCacheClearError(RuntimeException exception, Cache cache) {
                log.warn("Cache CLEAR error on [{}]: {}", cache.getName(), exception.getMessage());
            }
        };
    }
}
