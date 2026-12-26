package com.rajbhog.dto.response;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;

import lombok.Builder;
import lombok.Getter;

@Getter
@Builder
public class ChatResponse {

    private String botName;
    private String reply;
    private List<QuickAction> actions;
    private List<ProductSnippet> products;
    private LocalDateTime timestamp;

    @Getter
    @Builder
    public static class QuickAction {
        private String label;
        private String path;
    }

    @Getter
    @Builder
    public static class ProductSnippet {
        private String name;
        private String slug;
        private String unit;
        private BigDecimal price;
        private boolean inStock;
    }
}
