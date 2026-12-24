package com.rajbhog.controller;

import java.io.IOException;
import java.util.Map;
import java.util.UUID;
import java.util.concurrent.TimeUnit;

import org.springframework.http.CacheControl;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;
import org.springframework.web.servlet.support.ServletUriComponentsBuilder;

import com.rajbhog.entity.UploadedImage;
import com.rajbhog.repository.UploadedImageRepository;

import lombok.RequiredArgsConstructor;

@RestController
@RequiredArgsConstructor
public class ImageUploadController {

    private static final long MAX_BYTES = 5L * 1024L * 1024L;
    private final UploadedImageRepository uploadedImageRepository;

    @PostMapping(value = "/api/admin/uploads/image", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public ResponseEntity<Map<String, Object>> uploadImage(
            @RequestParam("file") MultipartFile file
    ) throws IOException {
        if (file == null || file.isEmpty()) {
            throw new IllegalArgumentException("Please select an image file to upload.");
        }
        if (file.getSize() > MAX_BYTES) {
            throw new IllegalArgumentException("Image size must be 5 MB or less.");
        }
        String contentType = file.getContentType();
        if (contentType == null || !contentType.toLowerCase().startsWith("image/")) {
            throw new IllegalArgumentException("Only image files (PNG, JPG, WEBP) are allowed.");
        }

        String id = UUID.randomUUID().toString();
        UploadedImage saved = uploadedImageRepository.save(
                UploadedImage.builder()
                        .id(id)
                        .fileName(file.getOriginalFilename())
                        .contentType(contentType)
                        .data(file.getBytes())
                        .build()
        );

        String url = ServletUriComponentsBuilder.fromCurrentContextPath()
                .path("/api/uploads/images/")
                .path(saved.getId())
                .toUriString();

        return ResponseEntity.ok(Map.of(
                "id", saved.getId(),
                "url", url,
                "fileName", saved.getFileName() != null ? saved.getFileName() : "image",
                "contentType", saved.getContentType(),
                "size", file.getSize()
        ));
    }

    @GetMapping("/api/uploads/images/{id}")
    public ResponseEntity<byte[]> getImage(@PathVariable String id) {
        UploadedImage image = uploadedImageRepository.findById(id).orElse(null);
        if (image == null) {
            return ResponseEntity.notFound().build();
        }
        MediaType mediaType = MediaType.APPLICATION_OCTET_STREAM;
        try {
            mediaType = MediaType.parseMediaType(image.getContentType());
        } catch (Exception ignored) {
            // fallback
        }
        return ResponseEntity.ok()
                .contentType(mediaType)
                .cacheControl(CacheControl.maxAge(365, TimeUnit.DAYS).cachePublic())
                .header(HttpHeaders.CONTENT_DISPOSITION, "inline")
                .body(image.getData());
    }
}
