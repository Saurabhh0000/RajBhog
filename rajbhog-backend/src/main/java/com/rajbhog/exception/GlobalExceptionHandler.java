package com.rajbhog.exception;

import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.http.converter.HttpMessageNotReadableException;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;
import org.springframework.web.method.annotation.MethodArgumentTypeMismatchException;

import jakarta.validation.ConstraintViolationException;
import com.rajbhog.dto.response.ApiResponse;

@RestControllerAdvice
public class GlobalExceptionHandler {

    @ExceptionHandler(ResourceNotFoundException.class)
    public ResponseEntity<ApiResponse> handleNotFound(ResourceNotFoundException ex) {
        return build(HttpStatus.NOT_FOUND, ex.getMessage(), "Requested resource was not found.");
    }

    @ExceptionHandler(ApiException.class)
    public ResponseEntity<ApiResponse> handleApiException(ApiException ex) {
        return build(HttpStatus.BAD_REQUEST, ex.getMessage(), "Request could not be completed.");
    }

    @ExceptionHandler(OrderException.class)
    public ResponseEntity<ApiResponse> handleOrderException(OrderException ex) {
        return build(HttpStatus.BAD_REQUEST, ex.getMessage(), "Order action could not be completed.");
    }

    @ExceptionHandler(CouponException.class)
    public ResponseEntity<ApiResponse> handleCouponException(CouponException ex) {
        return build(HttpStatus.BAD_REQUEST, ex.getMessage(), "Coupon could not be applied.");
    }

    @ExceptionHandler(DeliveryNotAvailableException.class)
    public ResponseEntity<ApiResponse> handleDeliveryException(DeliveryNotAvailableException ex) {
        return build(HttpStatus.BAD_REQUEST, ex.getMessage(), "Delivery is not available at this address.");
    }

    @ExceptionHandler(IllegalArgumentException.class)
    public ResponseEntity<ApiResponse> handleIllegalArg(IllegalArgumentException ex) {
        return build(HttpStatus.BAD_REQUEST, ex.getMessage(), "Invalid request parameter.");
    }

    @ExceptionHandler(MethodArgumentNotValidException.class)
    public ResponseEntity<ApiResponse> handleValidationException(MethodArgumentNotValidException ex) {
        String msg = ex.getBindingResult().getFieldErrors().stream()
                .findFirst()
                .map(err -> err.getDefaultMessage())
                .orElse("Please check the entered details and try again.");
        return build(HttpStatus.BAD_REQUEST, msg, "Invalid request data.");
    }

    @ExceptionHandler(ConstraintViolationException.class)
    public ResponseEntity<ApiResponse> handleConstraintViolation(ConstraintViolationException ex) {
        String msg = ex.getConstraintViolations().stream()
                .findFirst()
                .map(v -> v.getMessage())
                .orElse("Please check the entered details and try again.");
        return build(HttpStatus.BAD_REQUEST, msg, "Invalid request parameter.");
    }

    @ExceptionHandler(MethodArgumentTypeMismatchException.class)
    public ResponseEntity<ApiResponse> handleTypeMismatch(MethodArgumentTypeMismatchException ex) {
        return build(HttpStatus.BAD_REQUEST, "Invalid value for '" + ex.getName() + "'.", "Invalid request parameter.");
    }

    @ExceptionHandler(HttpMessageNotReadableException.class)
    public ResponseEntity<ApiResponse> handleUnreadable(HttpMessageNotReadableException ex) {
        return build(HttpStatus.BAD_REQUEST, "Invalid request body. Please check your input.", "Malformed request.");
    }

    @ExceptionHandler(AccessDeniedException.class)
    public ResponseEntity<ApiResponse> handleAccessDenied(AccessDeniedException ex) {
        return build(HttpStatus.FORBIDDEN, "You do not have permission to perform this action.", "Access denied.");
    }

    @ExceptionHandler(DataIntegrityViolationException.class)
    public ResponseEntity<ApiResponse> handleConflict(DataIntegrityViolationException ex) {
        return build(HttpStatus.CONFLICT, "This record conflicts with existing data. Please refresh and try again.", "Data conflict.");
    }

    @ExceptionHandler(Exception.class)
    public ResponseEntity<ApiResponse> handleGenericException(Exception ex) {
        ex.printStackTrace();
        String msg = (ex.getMessage() != null && !ex.getMessage().isBlank())
                ? ex.getMessage()
                : "An unexpected server error occurred. Please try again.";
        // Keep internal SQL/stack noise out of user-facing messages
        if (msg.length() > 180 || msg.contains("org.hibernate") || msg.contains("java.sql")) {
            msg = "An unexpected server error occurred. Please try again.";
        }
        return build(HttpStatus.INTERNAL_SERVER_ERROR, msg, "Something went wrong.");
    }

    private ResponseEntity<ApiResponse> build(HttpStatus status, String message, String fallback) {
        String safe = (message != null && !message.isBlank()) ? message : fallback;
        return ResponseEntity.status(status).body(new ApiResponse(false, safe));
    }
}
