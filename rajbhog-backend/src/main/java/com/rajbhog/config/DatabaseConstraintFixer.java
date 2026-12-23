package com.rajbhog.config;

import java.sql.Connection;
import java.util.Arrays;
import java.util.stream.Collectors;

import javax.sql.DataSource;

import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Component;

import com.rajbhog.enums.OrderStatus;
import com.rajbhog.enums.PaymentMethod;
import com.rajbhog.enums.PaymentStatus;
import com.rajbhog.enums.Role;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;

/**
 * Hibernate ddl-auto=update does not update existing PostgreSQL CHECK constraints
 * when new values are added to Java enums (e.g., Role.DELIVERY_BOY or QC statuses).
 * This runner keeps PostgreSQL enum CHECK constraints in sync automatically on startup.
 */
@Slf4j
@Component
@RequiredArgsConstructor
public class DatabaseConstraintFixer implements ApplicationRunner {

    private final DataSource dataSource;
    private final JdbcTemplate jdbcTemplate;

    @Override
    public void run(ApplicationArguments args) {
        if (!isPostgreSql()) {
            return;
        }

        log.info("Syncing PostgreSQL enum CHECK constraints...");

        // Ensure existing users have active = true when column was newly added
        try {
            jdbcTemplate.execute("UPDATE users SET active = true WHERE active IS NULL");
        } catch (Exception e) {
            log.debug("Skipped users.active backfill: {}", e.getMessage());
        }

        syncCheckConstraint("users", "role", "users_role_check", Role.values());
        syncCheckConstraint("notifications", "target_role", "notifications_target_role_check", Role.values());
        syncCheckConstraint("orders", "order_status", "orders_order_status_check", OrderStatus.values());
        syncCheckConstraint("orders", "payment_status", "orders_payment_status_check", PaymentStatus.values());
        syncCheckConstraint("payments", "payment_status", "payments_payment_status_check", PaymentStatus.values());
        syncCheckConstraint("orders", "payment_method", "orders_payment_method_check", PaymentMethod.values());
        syncCheckConstraint("payments", "payment_method", "payments_payment_method_check", PaymentMethod.values());
    }

    private boolean isPostgreSql() {
        try (Connection conn = dataSource.getConnection()) {
            String product = conn.getMetaData().getDatabaseProductName();
            return product != null && product.toLowerCase().contains("postgresql");
        } catch (Exception e) {
            log.warn("Could not detect database product for constraint sync: {}", e.getMessage());
            return false;
        }
    }

    private void syncCheckConstraint(
            String table,
            String column,
            String constraintName,
            Enum<?>[] values
    ) {
        String allowedList = Arrays.stream(values)
                .map(v -> "'" + v.name() + "'")
                .collect(Collectors.joining(", "));

        String dropSql = "ALTER TABLE " + table + " DROP CONSTRAINT IF EXISTS " + constraintName;
        String addSql = "ALTER TABLE " + table + " ADD CONSTRAINT " + constraintName
                + " CHECK (" + column + " IN (" + allowedList + "))";

        try {
            jdbcTemplate.execute(dropSql);
            jdbcTemplate.execute(addSql);
            log.info("Synced CHECK constraint {} on {}.{}", constraintName, table, column);
        } catch (Exception e) {
            log.warn("Could not sync constraint {} on {}.{}: {}", constraintName, table, column, e.getMessage());
        }
    }
}
