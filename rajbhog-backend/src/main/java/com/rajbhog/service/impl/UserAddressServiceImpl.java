package com.rajbhog.service.impl;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.List;
import java.util.Map;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.rajbhog.dto.request.AddAddressRequest;
import com.rajbhog.dto.request.LiveLocationAddressRequest;
import com.rajbhog.dto.response.UserAddressResponse;
import com.rajbhog.entity.User;
import com.rajbhog.entity.UserAddress;
import com.rajbhog.exception.ResourceNotFoundException;
import com.rajbhog.repository.UserAddressRepository;
import com.rajbhog.repository.UserRepository;
import com.rajbhog.service.UserAddressService;

import lombok.RequiredArgsConstructor;

@Service
@RequiredArgsConstructor
@Transactional
public class UserAddressServiceImpl implements UserAddressService {

    private final UserRepository userRepository;
    private final UserAddressRepository userAddressRepository;

    @Value("${rajbhog.store.latitude:25.102699}")
    private double storeLatitude;

    @Value("${rajbhog.store.longitude:84.123001}")
    private double storeLongitude;

    @Value("${rajbhog.store.delivery-radius-km:10}")
    private double deliveryRadiusKm;

    @Override
    public UserAddressResponse addAddress(AddAddressRequest request) {

        User user = getCurrentUser();
        
        boolean isDefault = Boolean.TRUE.equals(request.getIsDefault());

        // If new address is default → clear old default
        if (isDefault) {
            userAddressRepository.clearDefaultForUser(user);
        }

        UserAddress address = userAddressRepository.save(
                UserAddress.builder()
                        .user(user)
                        .addressLine1(request.getAddressLine1())
                        .addressLine2(request.getAddressLine2())
                        .city(request.getCity())
                        .state(request.getState())
                        .pincode(request.getPincode())
                        .isDefault(isDefault)
                        .build()
        );

        return map(address);
    }

    @Override
    public Map<String, Object> saveLiveLocationAddress(LiveLocationAddressRequest request) {
        User user = getCurrentUser();
        double distKm = haversineKm(
                storeLatitude,
                storeLongitude,
                request.getLatitude(),
                request.getLongitude()
        );
        double roundedKm = BigDecimal.valueOf(distKm)
                .setScale(2, RoundingMode.HALF_UP)
                .doubleValue();

        if (distKm > deliveryRadiusKm) {
            return Map.of(
                    "deliverable", false,
                    "distanceKm", roundedKm,
                    "radiusKm", deliveryRadiusKm,
                    "title", "We're Expanding Soon!",
                    "message", "You are currently " + roundedKm + " km away from our Nokha store (we deliver within "
                            + (int) deliveryRadiusKm + " km). Soon we will be available in your area!"
            );
        }

        String line1 = cleanOrDefault(request.getAddressLine1(), "Live Location (" + String.format("%.4f, %.4f", request.getLatitude(), request.getLongitude()) + ")");
        if (line1.length() < 5) {
            line1 = "Near " + line1;
        }
        String line2 = (request.getAddressLine2() != null && !request.getAddressLine2().isBlank())
                ? request.getAddressLine2().trim()
                : "Detected via Live GPS";
        String city = cleanOrDefault(request.getCity(), "Nokha");
        String state = cleanOrDefault(request.getState(), "Bihar");
        String rawPin = request.getPincode() != null ? request.getPincode().replaceAll("\\D", "") : "";
        String pincode = rawPin.length() == 6 ? rawPin : "802215";

        userAddressRepository.clearDefaultForUser(user);
        UserAddress saved = userAddressRepository.save(
                UserAddress.builder()
                        .user(user)
                        .addressLine1(line1)
                        .addressLine2(line2)
                        .city(city)
                        .state(state)
                        .pincode(pincode)
                        .isDefault(true)
                        .build()
        );

        return Map.of(
                "deliverable", true,
                "distanceKm", roundedKm,
                "radiusKm", deliveryRadiusKm,
                "address", map(saved),
                "message", "Awesome! You are " + roundedKm + " km from our store. Live location saved to your address."
        );
    }

    private double haversineKm(double lat1, double lon1, double lat2, double lon2) {
        final double R = 6371.0;
        double dLat = Math.toRadians(lat2 - lat1);
        double dLon = Math.toRadians(lon2 - lon1);
        double a = Math.sin(dLat / 2) * Math.sin(dLat / 2)
                + Math.cos(Math.toRadians(lat1)) * Math.cos(Math.toRadians(lat2))
                * Math.sin(dLon / 2) * Math.sin(dLon / 2);
        double c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
        return R * c;
    }

    private String cleanOrDefault(String val, String fallback) {
        return (val != null && !val.isBlank()) ? val.trim() : fallback;
    }

    @Override
    public List<UserAddressResponse> getMyAddresses() {

        User user = getCurrentUser();

        return userAddressRepository.findByUser(user)
                .stream()
                .map(this::map)
                .toList();
    }

    @Override
    public UserAddressResponse makeDefault(Long addressId) {

        User user = getCurrentUser();

        UserAddress address = userAddressRepository
                .findByIdAndUser(addressId, user)
                .orElseThrow(() -> new ResourceNotFoundException("Address not found"));

        userAddressRepository.clearDefaultForUser(user);
        address.setDefault(true);

        return map(address);
    }

    @Override
    public void deleteAddress(Long addressId) {

        User user = getCurrentUser();

        UserAddress address = userAddressRepository
                .findByIdAndUser(addressId, user)
                .orElseThrow(() -> new ResourceNotFoundException("Address not found"));

        userAddressRepository.delete(address);
    }

    // 🔐 Helpers

    private User getCurrentUser() {
        String email = SecurityContextHolder.getContext()
                .getAuthentication()
                .getName();

        return userRepository.findByEmail(email)
                .orElseThrow(() -> new ResourceNotFoundException("User not found"));
    }

    private UserAddressResponse map(UserAddress a) {
        return UserAddressResponse.builder()
                .id(a.getId())
                .addressLine1(a.getAddressLine1())
                .addressLine2(a.getAddressLine2())
                .city(a.getCity())
                .state(a.getState())
                .pincode(a.getPincode())
                .isDefault(a.isDefault())
                .build();
    }
}
