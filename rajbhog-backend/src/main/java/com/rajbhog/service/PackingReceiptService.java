package com.rajbhog.service;

import com.rajbhog.dto.response.AdminOrderResponse;

public interface PackingReceiptService {
    byte[] generateReceiptPdf(AdminOrderResponse order);
}
