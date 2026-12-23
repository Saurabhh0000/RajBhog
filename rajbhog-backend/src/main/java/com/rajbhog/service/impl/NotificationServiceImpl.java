package com.rajbhog.service.impl;

import java.io.IOException;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.CopyOnWriteArrayList;

import org.springframework.data.domain.PageRequest;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.servlet.mvc.method.annotation.SseEmitter;

import com.rajbhog.dto.response.NotificationResponse;
import com.rajbhog.entity.Notification;
import com.rajbhog.entity.User;
import com.rajbhog.enums.Role;
import com.rajbhog.exception.ResourceNotFoundException;
import com.rajbhog.repository.NotificationRepository;
import com.rajbhog.repository.UserRepository;
import com.rajbhog.service.NotificationService;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;

@Service
@RequiredArgsConstructor
@Slf4j
public class NotificationServiceImpl implements NotificationService {

    private static final long SSE_TIMEOUT_MS = 30L * 60L * 1000L; // 30 minutes

    private final NotificationRepository notificationRepository;
    private final UserRepository userRepository;

    // Active SSE connections keyed by normalized user email
    private final Map<String, CopyOnWriteArrayList<SseEmitter>> emitters = new ConcurrentHashMap<>();

    @Override
    public SseEmitter subscribe(String email) {
        String key = normalize(email);
        SseEmitter emitter = new SseEmitter(SSE_TIMEOUT_MS);

        emitters.computeIfAbsent(key, k -> new CopyOnWriteArrayList<>()).add(emitter);

        Runnable cleanup = () -> removeEmitter(key, emitter);
        emitter.onCompletion(cleanup);
        emitter.onTimeout(cleanup);
        emitter.onError(ex -> cleanup.run());

        try {
            long unread = notificationRepository.countByRecipientEmailAndIsReadFalse(key);
            emitter.send(SseEmitter.event()
                    .name("connected")
                    .data(Map.of("unreadCount", unread)));
        } catch (IOException ex) {
            removeEmitter(key, emitter);
        }

        return emitter;
    }

    @Override
    @Transactional
    public void notifyUser(String email, Role role, String type, String title, String message, String link) {
        if (email == null || email.isBlank()) {
            return;
        }
        String key = normalize(email);

        try {
            Notification saved = notificationRepository.save(
                    Notification.builder()
                            .recipientEmail(key)
                            .targetRole(role != null ? role : Role.CUSTOMER)
                            .type(truncate(type, 50))
                            .title(truncate(title, 160))
                            .message(truncate(message, 500))
                            .link(truncate(link, 240))
                            .isRead(false)
                            .build()
            );

            NotificationResponse payload = map(saved);
            long unreadCount = notificationRepository.countByRecipientEmailAndIsReadFalse(key);
            pushEvent(key, "notification", Map.of(
                    "notification", payload,
                    "unreadCount", unreadCount
            ));
        } catch (Exception ex) {
            log.warn("Failed to create/push notification for {}: {}", key, ex.getMessage());
        }
    }

    @Override
    @Transactional
    public void notifyAdmins(String type, String title, String message, String link) {
        try {
            List<User> admins = userRepository.findByRole(Role.ADMIN);
            for (User admin : admins) {
                notifyUser(admin.getEmail(), Role.ADMIN, type, title, message, link);
            }
        } catch (Exception ex) {
            log.warn("Failed to notify admins ({}): {}", type, ex.getMessage());
        }
    }

    @Override
    public void sendDirectEvent(String email, String eventName, Object data) {
        if (email == null || email.isBlank()) {
            return;
        }
        String key = normalize(email);
        pushEvent(key, eventName, data);
    }

    @Override
    public void broadcastEventToRole(Role role, String eventName, Object data) {
        if (role == null) {
            return;
        }
        try {
            List<User> users = userRepository.findByRole(role);
            for (User user : users) {
                pushEvent(normalize(user.getEmail()), eventName, data);
            }
        } catch (Exception ex) {
            log.warn("Failed to broadcast {} to role {}: {}", eventName, role, ex.getMessage());
        }
    }

    @Override
    @Transactional(readOnly = true)
    public List<NotificationResponse> getRecentNotifications(String email, int limit) {
        String key = normalize(email);
        int safeLimit = Math.max(1, Math.min(limit, 100));
        return notificationRepository
                .findByRecipientEmailOrderByCreatedAtDesc(key, PageRequest.of(0, safeLimit))
                .stream()
                .map(this::map)
                .toList();
    }

    @Override
    @Transactional(readOnly = true)
    public long getUnreadCount(String email) {
        return notificationRepository.countByRecipientEmailAndIsReadFalse(normalize(email));
    }

    @Override
    @Transactional
    public NotificationResponse markAsRead(Long id, String email) {
        String key = normalize(email);
        Notification n = notificationRepository.findByIdAndRecipientEmail(id, key)
                .orElseThrow(() -> new ResourceNotFoundException("Notification not found"));
        if (!n.isRead()) {
            n.setRead(true);
            n = notificationRepository.save(n);
            pushUnreadCount(key);
        }
        return map(n);
    }

    @Override
    @Transactional
    public void markAllAsRead(String email) {
        String key = normalize(email);
        notificationRepository.markAllReadByRecipientEmail(key);
        pushUnreadCount(key);
    }

    @Override
    @Transactional
    public void deleteNotification(Long id, String email) {
        String key = normalize(email);
        Notification n = notificationRepository.findByIdAndRecipientEmail(id, key)
                .orElseThrow(() -> new ResourceNotFoundException("Notification not found"));
        notificationRepository.delete(n);
        pushUnreadCount(key);
    }

    /** Periodic keep-alive ping so proxies (Render/Nginx/CDN) keep SSE open. */
    @Scheduled(fixedRate = 25000)
    public void sendHeartbeat() {
        emitters.forEach((email, list) -> {
            for (SseEmitter emitter : list) {
                try {
                    emitter.send(SseEmitter.event().comment("ping"));
                } catch (Exception ex) {
                    removeEmitter(email, emitter);
                }
            }
        });
    }

    private void pushUnreadCount(String key) {
        long unread = notificationRepository.countByRecipientEmailAndIsReadFalse(key);
        pushEvent(key, "unread_count", Map.of("unreadCount", unread));
    }

    private void pushEvent(String key, String eventName, Object data) {
        List<SseEmitter> list = emitters.get(key);
        if (list == null || list.isEmpty()) {
            return;
        }
        for (SseEmitter emitter : list) {
            try {
                emitter.send(SseEmitter.event().name(eventName).data(data));
            } catch (Exception ex) {
                removeEmitter(key, emitter);
            }
        }
    }

    private void removeEmitter(String key, SseEmitter emitter) {
        List<SseEmitter> list = emitters.get(key);
        if (list != null) {
            list.remove(emitter);
            if (list.isEmpty()) {
                emitters.remove(key);
            }
        }
    }

    private String normalize(String email) {
        return email == null ? "" : email.trim().toLowerCase(Locale.ROOT);
    }

    private String truncate(String value, int maxLen) {
        if (value == null) return "";
        return value.length() <= maxLen ? value : value.substring(0, maxLen);
    }

    private NotificationResponse map(Notification n) {
        return NotificationResponse.builder()
                .id(n.getId())
                .type(n.getType())
                .title(n.getTitle())
                .message(n.getMessage())
                .link(n.getLink())
                .read(n.isRead())
                .createdAt(n.getCreatedAt())
                .build();
    }
}
