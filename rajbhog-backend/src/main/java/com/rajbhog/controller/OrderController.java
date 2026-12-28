package com.rajbhog.controller;

import java.util.List;

import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import com.rajbhog.dto.request.PlaceOrderRequest;
import com.rajbhog.dto.request.RateDeliveryRequest;
import com.rajbhog.dto.response.OrderEmailDto;
import com.rajbhog.dto.response.OrderResponse;
import com.rajbhog.dto.response.PlaceOrderResponse;
import com.rajbhog.service.IdempotencyService;
import com.rajbhog.service.InvoiceService;
import com.rajbhog.service.OrderService;

import org.springframework.validation.annotation.Validated;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import lombok.RequiredArgsConstructor;

@RestController
@RequestMapping("/api/orders")
@RequiredArgsConstructor
@Validated
@Tag(name = "Orders")
public class OrderController {

    private final OrderService orderService;
    private final InvoiceService invoiceService;
    private final IdempotencyService idempotencyService;

    @PostMapping
    public ResponseEntity<PlaceOrderResponse> placeOrder(
            @RequestHeader(value = "Idempotency-Key", required = false) String idempotencyKey,
            @RequestBody PlaceOrderRequest request) {

        PlaceOrderResponse response = idempotencyService.execute(
                "PLACE_ORDER",
                idempotencyKey,
                PlaceOrderResponse.class,
                () -> orderService.placeOrder(
                        request.getCouponCode(),
                        request.isUseWallet()
                )
        );
        return ResponseEntity.ok(response);
    }


    @GetMapping
    public ResponseEntity<List<OrderResponse>> getMyOrders() {
        return ResponseEntity.ok(orderService.getMyOrders());
    }

    @GetMapping("/{orderNumber}")
    public ResponseEntity<OrderResponse> getOrder(
            @PathVariable String orderNumber) {

        return ResponseEntity.ok(
                orderService.getOrderByOrderNumber(orderNumber)
        );
    }
    
    @PostMapping("/{orderNumber}/return")
    public ResponseEntity<Void> requestReturn(
            @PathVariable String orderNumber,
            @RequestParam @NotBlank(message = "Return reason is required")
            @Size(min = 5, max = 500, message = "Return reason must be between 5 and 500 characters") String reason) {

        orderService.requestReturn(orderNumber, reason);
        return ResponseEntity.noContent().build();
    }

    @PutMapping("/{orderNumber}/cancel")
    public ResponseEntity<Void> cancelOrder(
            @PathVariable String orderNumber) {

        orderService.cancelOrder(orderNumber);
        return ResponseEntity.noContent().build();
    }

    @PostMapping("/{orderNumber}/rate-delivery")
    public ResponseEntity<OrderResponse> rateDelivery(
            @PathVariable String orderNumber,
            @org.springframework.validation.annotation.Validated @RequestBody RateDeliveryRequest request) {
        return ResponseEntity.ok(
                orderService.rateDeliveryPartner(orderNumber, request.getRating(), request.getComment())
        );
    }
    
    @GetMapping("/{orderNumber}/invoice")
    public ResponseEntity<byte[]> downloadInvoice(@PathVariable String orderNumber) {
        OrderEmailDto dto = orderService.getInvoiceEmailDto(orderNumber);
        byte[] pdf = invoiceService.generateInvoiceFromDto(dto);

        return ResponseEntity.ok()
                .header(HttpHeaders.CONTENT_DISPOSITION,
                        "inline; filename=invoice_" + orderNumber + ".pdf")
                .contentType(MediaType.APPLICATION_PDF)
                .body(pdf);
    }
}


