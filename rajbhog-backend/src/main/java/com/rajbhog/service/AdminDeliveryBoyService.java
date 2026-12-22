package com.rajbhog.service;

import java.util.List;

import com.rajbhog.dto.request.CreateDeliveryBoyRequest;
import com.rajbhog.dto.request.UpdateDeliveryBoyRequest;
import com.rajbhog.dto.response.DeliveryBoyResponse;

public interface AdminDeliveryBoyService {

    List<DeliveryBoyResponse> getAllDeliveryBoys();

    DeliveryBoyResponse createDeliveryBoy(CreateDeliveryBoyRequest request);

    DeliveryBoyResponse updateDeliveryBoy(Long id, UpdateDeliveryBoyRequest request);

    DeliveryBoyResponse updateActiveStatus(Long id, boolean active);

    void deleteDeliveryBoy(Long id);

    void assignOrder(String orderNumber, Long deliveryBoyId);
}
