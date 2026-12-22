package com.rajbhog.enums;

public enum OrderStatus {
    PLACED,              // Order created
    CONFIRMED,           // Admin confirmed
    PACKED,              // Items packed
    OUT_FOR_DELIVERY,    // Delivery started
    DELIVERED,           // Completed
    CANCELLED,           // Cancelled (user or 24h auto-cancel)
    RETURN_REQUESTED,    // Customer requested return (within 24h of delivery)
    RETURN_APPROVED,     // Admin approved return; awaiting pickup scheduling
    RETURN_REJECTED,     // Return rejected (no refund)
    PICKUP_SCHEDULED,    // Pickup assigned/scheduled for delivery partner
    RETURN_PICKED_UP,    // Item picked up and sent to store for quality check
    QC_PASSED,           // Quality check passed -> refund credited to wallet
    QC_FAILED            // Quality check failed -> no refund
}
