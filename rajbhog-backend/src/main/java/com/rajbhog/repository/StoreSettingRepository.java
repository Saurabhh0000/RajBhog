package com.rajbhog.repository;

import org.springframework.data.jpa.repository.JpaRepository;

import com.rajbhog.entity.StoreSetting;

public interface StoreSettingRepository extends JpaRepository<StoreSetting, Long> {
}
