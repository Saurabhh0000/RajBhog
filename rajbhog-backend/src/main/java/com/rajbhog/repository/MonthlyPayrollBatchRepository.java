package com.rajbhog.repository;

import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;

import com.rajbhog.entity.MonthlyPayrollBatch;

public interface MonthlyPayrollBatchRepository extends JpaRepository<MonthlyPayrollBatch, Long> {
    Optional<MonthlyPayrollBatch> findByPeriodKey(String periodKey);
}
