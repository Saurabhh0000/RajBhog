package com.rajbhog.service;

import java.util.List;

import org.springframework.web.servlet.mvc.method.annotation.SseEmitter;

import com.rajbhog.dto.response.NotificationResponse;
import com.rajbhog.enums.Role;

public interface NotificationService {

    SseEmitter subscribe(String email);

    void notifyUser(String email, Role role, String type, String title, String message, String link);

    void notifyAdmins(String type, String title, String message, String link);

    void sendDirectEvent(String email, String eventName, Object data);

    void broadcastEventToRole(Role role, String eventName, Object data);

    List<NotificationResponse> getRecentNotifications(String email, int limit);

    long getUnreadCount(String email);

    NotificationResponse markAsRead(Long id, String email);

    void markAllAsRead(String email);

    void deleteNotification(Long id, String email);
}
