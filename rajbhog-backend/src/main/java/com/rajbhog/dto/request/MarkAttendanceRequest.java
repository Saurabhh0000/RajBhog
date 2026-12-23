package com.rajbhog.dto.request;

import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
public class MarkAttendanceRequest {
    private String date;   // YYYY-MM-DD (defaults to today)
    private String status; // PRESENT, HALF_DAY, ABSENT, LEAVE
    private String notes;
}
