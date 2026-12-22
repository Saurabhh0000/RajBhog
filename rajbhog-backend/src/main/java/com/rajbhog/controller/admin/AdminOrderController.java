package com.rajbhog.controller.admin;

import java.util.List;

import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.validation.annotation.Validated;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import com.rajbhog.dto.request.UpdateOrderStatusRequest;
import com.rajbhog.dto.request.UpdatePaymentStatusRequest;
import com.rajbhog.dto.response.AdminOrderResponse;
import com.rajbhog.enums.OrderStatus;
import com.rajbhog.service.AdminOrderService;
import com.rajbhog.service.AdminPaymentService;
import com.rajbhog.service.PackingReceiptService;

import lombok.RequiredArgsConstructor;

@RestController
@RequestMapping("/api/admin/orders")
@RequiredArgsConstructor
public class AdminOrderController {

    private final AdminOrderService adminOrderService;
    private final AdminPaymentService adminPaymentService;
    private final PackingReceiptService packingReceiptService;

    @GetMapping
    public ResponseEntity<List<AdminOrderResponse>> getAllOrders() {
        return ResponseEntity.ok(adminOrderService.getAllOrders());
    }

    @GetMapping("/{orderNumber}")
    public ResponseEntity<AdminOrderResponse> getOrder(
            @PathVariable String orderNumber) {
        return ResponseEntity.ok(
                adminOrderService.getOrderByOrderNumber(orderNumber)
        );
    }

    @GetMapping("/{orderNumber}/receipt")
    public ResponseEntity<byte[]> downloadPackingReceipt(
            @PathVariable String orderNumber) {
        AdminOrderResponse order = adminOrderService.getOrderByOrderNumber(orderNumber);
        byte[] pdf = packingReceiptService.generateReceiptPdf(order);

        return ResponseEntity.ok()
                .header(HttpHeaders.CONTENT_DISPOSITION,
                        "inline; filename=receipt_" + orderNumber + ".pdf")
                .contentType(MediaType.APPLICATION_PDF)
                .body(pdf);
    }

    @PutMapping("/{orderNumber}/status")
    public ResponseEntity<Void> updateOrderStatus(
            @PathVariable String orderNumber,
            @Validated @RequestBody UpdateOrderStatusRequest request) {

        adminOrderService.updateOrderStatus(orderNumber, request);
        return ResponseEntity.noContent().build();
    }

    @PatchMapping("/{orderNumber}/return")
    public ResponseEntity<Void> handleReturn(
            @PathVariable String orderNumber,
            @RequestParam OrderStatus status,
            @RequestParam(required = false) String notes) {

        adminOrderService.updateReturnWorkflow(orderNumber, status, notes);
        return ResponseEntity.noContent().build();
    }

    @PutMapping("/{orderNumber}/payment")
    public ResponseEntity<Void> updatePaymentStatus(
            @PathVariable String orderNumber,
            @Validated @RequestBody UpdatePaymentStatusRequest request) {

        adminPaymentService.updatePaymentStatus(orderNumber, request);
        return ResponseEntity.noContent().build();
    }
}
