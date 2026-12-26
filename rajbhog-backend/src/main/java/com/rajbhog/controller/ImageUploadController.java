package com.rajbhog.controller;

import java.io.IOException;
import java.util.Locale;
import java.util.Map;
import java.util.Set;
import java.util.UUID;
import java.util.concurrent.TimeUnit;

import org.springframework.http.CacheControl;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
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
    private static final Set<String> ALLOWED_MIME_TYPES = Set.of(
            "image/png",
            "image/jpeg",
            "image/jpg",
            "image/webp"
    );
    private static final Set<String> ALLOWED_EXTENSIONS = Set.of(".png", ".jpg", ".jpeg", ".webp");

    private final UploadedImageRepository uploadedImageRepository;

    @PreAuthorize("hasRole('ADMIN')")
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
        String contentType = file.getContentType() != null
                ? file.getContentType().toLowerCase(Locale.ROOT).trim()
                : "";
        if (!ALLOWED_MIME_TYPES.contains(contentType)) {
            throw new IllegalArgumentException("Only PNG, JPG, JPEG, and WEBP image files are allowed.");
        }

        String rawName = file.getOriginalFilename() != null ? file.getOriginalFilename().trim() : "image.png";
        String lowerName = rawName.toLowerCase(Locale.ROOT);
        int dotIdx = lowerName.lastIndexOf('.');
        String ext = dotIdx >= 0 ? lowerName.substring(dotIdx) : "";
        if (!ALLOWED_EXTENSIONS.contains(ext)) {
            throw new IllegalArgumentException("Invalid file extension. Only .png, .jpg, .jpeg, .webp are allowed.");
        }
        // Reject double-extension tricks like selfie.jpg.php or shell.php.jpg
        String baseName = rawName.substring(Math.max(rawName.lastIndexOf('/'), rawName.lastIndexOf('\\')) + 1);
        if (baseName.contains(".php") || baseName.contains(".jsp") || baseName.contains(".html") || baseName.contains(".svg")) {
            throw new IllegalArgumentException("Suspicious filename rejected.");
        }

        byte[] bytes = file.getBytes();
        String detectedMime = detectRasterImageMime(bytes);
        if (detectedMime == null) {
            throw new IllegalArgumentException("Uploaded file is not a valid PNG, JPEG, or WEBP image.");
        }

        String safeFileName = "img_" + UUID.randomUUID().toString().substring(0, 8) + ext;
        String id = UUID.randomUUID().toString();
        UploadedImage saved = uploadedImageRepository.save(
                UploadedImage.builder()
                        .id(id)
                        .fileName(safeFileName)
                        .contentType(detectedMime)
                        .data(bytes)
                        .build()
        );

        String url = ServletUriComponentsBuilder.fromCurrentContextPath()
                .path("/api/uploads/images/")
                .path(saved.getId())
                .toUriString();

        return ResponseEntity.ok(Map.of(
                "id", saved.getId(),
                "url", url,
                "fileName", saved.getFileName(),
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
        MediaType mediaType = MediaType.IMAGE_PNG;
        if (image.getContentType() != null && ALLOWED_MIME_TYPES.contains(image.getContentType().toLowerCase(Locale.ROOT))) {
            mediaType = MediaType.parseMediaType(image.getContentType());
        }
        return ResponseEntity.ok()
                .contentType(mediaType)
                .cacheControl(CacheControl.maxAge(365, TimeUnit.DAYS).cachePublic())
                .header(HttpHeaders.CONTENT_DISPOSITION, "inline")
                .header("X-Content-Type-Options", "nosniff")
                .body(image.getData());
    }

    private String detectRasterImageMime(byte[] bytes) {
        if (bytes == null || bytes.length < 12) {
            return null;
        }
        // PNG: 89 50 4E 47 0D 0A 1A 0A
        if (bytes[0] == (byte) 0x89 && bytes[1] == 0x50 && bytes[2] == 0x4E && bytes[3] == 0x47
                && bytes[4] == 0x0D && bytes[5] == 0x0A && bytes[6] == 0x1A && bytes[7] == 0x0A) {
            return "image/png";
        }
        // JPEG: FF D8 FF
        if (bytes[0] == (byte) 0xFF && bytes[1] == (byte) 0xD8 && bytes[2] == (byte) 0xFF) {
            return "image/jpeg";
        }
        // WEBP: RIFF....WEBP
        if (bytes[0] == 'R' && bytes[1] == 'I' && bytes[2] == 'F' && bytes[3] == 'F'
                && bytes[8] == 'W' && bytes[9] == 'E' && bytes[10] == 'B' && bytes[11] == 'P') {
            return "image/webp";
        }
        return null;
    }
}
