package com.rajbhog.dto.request;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
public class MarkAttendanceRequest {
    @Pattern(regexp = "^$|^\\d{4}-\\d{2}-\\d{2}$", message = "Date must be in YYYY-MM-DD format")
    private String date;   // YYYY-MM-DD (defaults to today)

    @NotBlank(message = "Attendance status is required")
    @Pattern(regexp = "^(PRESENT|HALF_DAY|ABSENT|LEAVE)$", message = "Status must be PRESENT, HALF_DAY, ABSENT, or LEAVE")
    private String status; // PRESENT, HALF_DAY, ABSENT, LEAVE

    @Size(max = 300, message = "Notes cannot exceed 300 characters")
    private String notes;
}
