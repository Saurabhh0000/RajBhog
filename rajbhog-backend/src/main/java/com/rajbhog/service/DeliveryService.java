package com.rajbhog.service;

import java.util.List;

import com.rajbhog.dto.request.DeliveryQcRequest;
import com.rajbhog.dto.request.UpdateRiderLocationRequest;
import com.rajbhog.dto.request.UpdateRiderSettingsRequest;
import com.rajbhog.dto.response.DeliveryDashboardResponse;
import com.rajbhog.dto.response.DeliveryEarningsResponse;
import com.rajbhog.dto.response.DeliveryOrderResponse;
import com.rajbhog.dto.response.DeliverySettingsResponse;

public interface DeliveryService {

    DeliveryDashboardResponse getDashboard(String email);

    List<DeliveryOrderResponse> getAssignedOrders(String email);

    DeliveryOrderResponse startDelivery(String email, String orderNumber);

    DeliveryOrderResponse collectCodPayment(String email, String orderNumber, String mode, String reference);

    DeliveryOrderResponse markDelivered(String email, String orderNumber, boolean codCollected, String paymentMode, String reference);

    DeliveryOrderResponse markReturnPickedUp(String email, String orderNumber);

    DeliveryOrderResponse submitQualityCheck(String email, String orderNumber, DeliveryQcRequest request);

    DeliverySettingsResponse updateLocation(String email, UpdateRiderLocationRequest request);

    DeliverySettingsResponse updateDutyStatus(String email, boolean onDuty);

    DeliverySettingsResponse getSettings(String email);

    DeliverySettingsResponse updateSettings(String email, UpdateRiderSettingsRequest request);

    DeliveryEarningsResponse getEarnings(String email);
}
