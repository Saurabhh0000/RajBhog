package com.rajbhog.repository;

import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;

import com.rajbhog.entity.VisitorLead;

public interface VisitorLeadRepository extends JpaRepository<VisitorLead, Long> {
    Optional<VisitorLead> findByEmailIgnoreCase(String email);
    List<VisitorLead> findBySubscribedTrueOrderByCreatedAtDesc();
    List<VisitorLead> findAllByOrderByCreatedAtDesc();
    long countBySubscribedTrue();
}
