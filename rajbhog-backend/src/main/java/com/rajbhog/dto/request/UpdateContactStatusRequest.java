package com.rajbhog.dto.request;

import com.rajbhog.enums.ContactStatus;

import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
public class UpdateContactStatusRequest {

    @NotNull(message = "Status is required")
    private ContactStatus status; // OPEN, IN_PROGRESS, RESOLVED

    @Size(max = 1000, message = "Resolution message cannot exceed 1000 characters")
    private String resolutionMessage;
}
