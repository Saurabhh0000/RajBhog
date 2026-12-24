package com.rajbhog.repository;

import org.springframework.data.jpa.repository.JpaRepository;

import com.rajbhog.entity.UploadedImage;

public interface UploadedImageRepository extends JpaRepository<UploadedImage, String> {
}
