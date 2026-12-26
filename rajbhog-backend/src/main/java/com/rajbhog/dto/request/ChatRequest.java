package com.rajbhog.dto.request;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
public class ChatRequest {

    @NotBlank(message = "Please type a message.")
    @Size(max = 500, message = "Message is too long (max 500 characters).")
    private String message;
}
