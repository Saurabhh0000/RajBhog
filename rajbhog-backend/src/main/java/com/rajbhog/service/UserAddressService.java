package com.rajbhog.service;

import java.util.List;
import java.util.Map;

import com.rajbhog.dto.request.AddAddressRequest;
import com.rajbhog.dto.request.LiveLocationAddressRequest;
import com.rajbhog.dto.response.UserAddressResponse;

public interface UserAddressService {

    UserAddressResponse addAddress(AddAddressRequest request);

    Map<String, Object> saveLiveLocationAddress(LiveLocationAddressRequest request);

    List<UserAddressResponse> getMyAddresses();

    UserAddressResponse makeDefault(Long addressId);

    void deleteAddress(Long addressId);
}
