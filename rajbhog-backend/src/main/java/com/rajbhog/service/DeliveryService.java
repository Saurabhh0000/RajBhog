package com.rajbhog.service;

import java.util.List;

import com.rajbhog.dto.request.DeliveryQcRequest;
import com.rajbhog.dto.response.DeliveryDashboardResponse;
import com.rajbhog.dto.response.DeliveryOrderResponse;

public interface DeliveryService {

    DeliveryDashboardResponse getDashboard(String email);

    List<DeliveryOrderResponse> getAssignedOrders(String email);

    DeliveryOrderResponse startDelivery(String email, String orderNumber);

    DeliveryOrderResponse markDelivered(String email, String orderNumber, boolean codCollected);

    DeliveryOrderResponse markReturnPickedUp(String email, String orderNumber);

    DeliveryOrderResponse submitQualityCheck(String email, String orderNumber, DeliveryQcRequest request);
}
