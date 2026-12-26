package com.rajbhog.repository;

import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;

import com.rajbhog.entity.VisitorVisit;

public interface VisitorVisitRepository extends JpaRepository<VisitorVisit, Long> {
    List<VisitorVisit> findTop50ByOrderByVisitedAtDesc();
}
