package com.rajbhog.service;

import com.rajbhog.dto.response.ChatResponse;

public interface ChatbotService {
    ChatResponse reply(String message, String userEmail);
}
