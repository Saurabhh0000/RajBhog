package com.rajbhog.dto.response;

import java.time.LocalDate;
import java.time.LocalDateTime;

import lombok.Builder;
import lombok.Getter;

@Getter
@Builder
public class DeliveryAttendanceResponse {
    private Long id;
    private Long deliveryBoyId;
    private String deliveryBoyName;
    private String deliveryBoyEmail;
    private String deliveryBoyPhone;
    private LocalDate attendanceDate;
    private LocalDateTime checkInAt;
    private LocalDateTime checkOutAt;
    private Long workedMinutes;
    private String status;
    private String notes;
    private String markedBy;
}
