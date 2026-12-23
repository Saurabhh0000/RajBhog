package com.rajbhog.repository;

import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;

import com.rajbhog.entity.DeliveryAttendance;
import com.rajbhog.entity.User;

public interface DeliveryAttendanceRepository extends JpaRepository<DeliveryAttendance, Long> {

    Optional<DeliveryAttendance> findByDeliveryBoyAndAttendanceDate(User deliveryBoy, LocalDate date);

    List<DeliveryAttendance> findByDeliveryBoyOrderByAttendanceDateDesc(User deliveryBoy);

    List<DeliveryAttendance> findByAttendanceDateBetweenOrderByAttendanceDateDesc(LocalDate start, LocalDate end);

    List<DeliveryAttendance> findAllByOrderByAttendanceDateDesc();

    List<DeliveryAttendance> findByDeliveryBoyAndAttendanceDateBetweenOrderByAttendanceDateDesc(
            User deliveryBoy, LocalDate start, LocalDate end);
}
