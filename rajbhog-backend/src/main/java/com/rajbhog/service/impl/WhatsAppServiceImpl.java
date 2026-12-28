package com.rajbhog.service.impl;

import java.time.Duration;
import java.util.Map;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Service;
import org.springframework.web.reactive.function.client.WebClient;

import com.rajbhog.service.WhatsAppService;

import lombok.extern.slf4j.Slf4j;

@Service
@Slf4j
public class WhatsAppServiceImpl implements WhatsAppService {

    @Value("${whatsapp.enabled:false}")
    private boolean whatsappEnabled;

    @Value("${whatsapp.phone-number-id:}")
    private String phoneNumberId;

    @Value("${whatsapp.access-token:}")
    private String accessToken;

    private final WebClient webClient = WebClient.builder()
            .baseUrl("https://graph.facebook.com/v19.0")
            .build();

    @Override
    public void sendWhatsAppMessage(String phoneNumber, String message) {
        String normalized = normalizeIndianPhone(phoneNumber);
        if (normalized == null || message == null || message.isBlank()) {
            return;
        }

        if (!whatsappEnabled || phoneNumberId == null || phoneNumberId.isBlank()
                || accessToken == null || accessToken.isBlank()) {
            log.info("[WhatsApp-DryRun] To={} | Message={}", normalized, message);
            return;
        }

        try {
            Map<String, Object> payload = Map.of(
                    "messaging_product", "whatsapp",
                    "to", normalized,
                    "type", "text",
                    "text", Map.of("body", message)
            );

            webClient.post()
                    .uri("/{phoneNumberId}/messages", phoneNumberId.trim())
                    .contentType(MediaType.APPLICATION_JSON)
                    .header("Authorization", "Bearer " + accessToken.trim())
                    .bodyValue(payload)
                    .retrieve()
                    .bodyToMono(String.class)
                    .timeout(Duration.ofSeconds(10))
                    .block();
        } catch (Exception ex) {
            log.warn("WhatsApp send failed for {}: {}", normalized, ex.getMessage());
        }
    }

    private String normalizeIndianPhone(String raw) {
        if (raw == null) return null;
        String digits = raw.replaceAll("\\D", "");
        if (digits.length() == 10) {
            return "91" + digits;
        }
        if (digits.length() == 12 && digits.startsWith("91")) {
            return digits;
        }
        return digits.length() >= 10 ? digits : null;
    }
}
