package com.renne.common.cache;

import org.ehcache.Cache;
import org.ehcache.CacheManager;
import org.ehcache.config.CacheConfiguration;
import org.ehcache.config.builders.CacheConfigurationBuilder;
import org.ehcache.config.builders.CacheManagerBuilder;
import org.ehcache.config.builders.ExpiryPolicyBuilder;
import org.ehcache.config.builders.ResourcePoolsBuilder;

import java.time.Duration;
import java.util.ArrayList;
import java.util.Collection;
import java.util.concurrent.TimeUnit;

public class EhCacheCache {

    private static CacheManager cacheManager;
    private static final String CACHE_NAME = "defaultCache";

    static {
        // 初始化缓存管理器
        cacheManager = CacheManagerBuilder.newCacheManagerBuilder().build();
        cacheManager.init();
    }

    public static void createCache() {
        CacheConfiguration<String, Object> cacheConfig = CacheConfigurationBuilder
                .newCacheConfigurationBuilder(String.class, Object.class,
                        ResourcePoolsBuilder.heap(1000))
                .build();
        cacheManager.createCache(CACHE_NAME, cacheConfig);
    }

    /**
     * 创建缓存，如果缓存已存在则不创建新的缓存实例
     *
     * @param cacheName  缓存名称
     * @param maxEntries 最大条目数
     * @param ttl        时间到活，单位毫秒
     */
    public static void createCache(String cacheName, int maxEntries, long ttl, TimeUnit timeUnit) {
        Cache<String, Object> cache = cacheManager.getCache(cacheName, String.class, Object.class);
        if (cache != null) {
            return;
        }
        CacheConfiguration<String, Object> cacheConfig = CacheConfigurationBuilder
                .newCacheConfigurationBuilder(String.class, Object.class,
                        ResourcePoolsBuilder.heap(maxEntries))
                .withExpiry(ExpiryPolicyBuilder.timeToLiveExpiration(convertToDuration(ttl, timeUnit)))
                .build();
        cacheManager.createCache(cacheName, cacheConfig);

    }

    /**
     * 将给定的时间单位和时间长度转换为 Duration 对象。
     *
     * @param ttl      时间长度
     * @param timeUnit 时间单位
     * @return 转换后的 Duration 对象
     */
    public static Duration convertToDuration(long ttl, TimeUnit timeUnit) {
        switch (timeUnit) {
            case NANOSECONDS:
                return Duration.ofNanos(ttl);
            case MICROSECONDS:
                return Duration.ofNanos(ttl * 1_000L);
            case MILLISECONDS:
                return Duration.ofMillis(ttl);
            case SECONDS:
                return Duration.ofSeconds(ttl);
            case MINUTES:
                return Duration.ofMinutes(ttl);
            case HOURS:
                return Duration.ofHours(ttl);
            case DAYS:
                return Duration.ofDays(ttl);
            default:
                throw new IllegalArgumentException("Unsupported TimeUnit: " + timeUnit);
        }
    }

    public static Collection<String> getKeys(String cacheName) {
        Collection<String> keys = new ArrayList<>();
        Cache<String, Object> cache = cacheManager.getCache(cacheName, String.class, Object.class);
        cache.iterator().forEachRemaining(entry -> {
            keys.add(entry.getKey());
        });
        return keys;

    }

    /**
     * 查询缓存
     *
     * @param key 缓存键
     * @return 缓存值
     */
    public static Object getFromCache(String key) {
        return getFromCache(CACHE_NAME, key);
    }

    /**
     * 查询缓存
     *
     * @param cacheName 缓存名称
     * @param key       缓存键
     * @return 缓存值
     */
    public static Object getFromCache(String cacheName, String key) {
        Cache<String, Object> cache = cacheManager.getCache(cacheName, String.class, Object.class);
        return cache.get(key);
    }

    /**
     * 添加或更新缓存
     *
     * @param key   缓存键
     * @param value 缓存值
     */
    public static void putInCache(String key, Object value) {
        putInCache(CACHE_NAME, key, value);
    }

    /**
     * 添加或更新缓存
     *
     * @param cacheName 缓存名称
     * @param key       缓存键
     * @param value     缓存值
     */
    public static void putInCache(String cacheName, String key, Object value) {
        Cache<String, Object> cache = cacheManager.getCache(cacheName, String.class, Object.class);
        if (cache == null) {
            CacheConfiguration<String, Object> cacheConfig = CacheConfigurationBuilder
                    .newCacheConfigurationBuilder(String.class, Object.class,
                            ResourcePoolsBuilder.heap(1000))
                    .build();
            cacheManager.createCache(cacheName, cacheConfig);
        }
        cache.put(key, value);
    }

    /**
     * 删除缓存
     *
     * @param key 缓存键
     */
    public static void removeCache(String key) {
        removeCache(CACHE_NAME, key);
    }

    /**
     * 删除缓存
     *
     * @param cacheName 缓存名称
     * @param key       缓存键
     */
    public static void removeCache(String cacheName, String key) {
        Cache<String, Object> cache = cacheManager.getCache(cacheName, String.class, Object.class);
        cache.remove(key);
    }

    /**
     * 清空整个缓存
     */
    public static void clearCache() {
        clearCache(CACHE_NAME);
    }

    /**
     * 清空整个缓存
     */
    public static void clearCache(String cacheName) {
        Cache<String, Object> cache = cacheManager.getCache(cacheName, String.class, Object.class);
        cache.clear();
    }
}

