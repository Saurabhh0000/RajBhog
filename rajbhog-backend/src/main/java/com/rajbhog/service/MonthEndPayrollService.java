package com.rajbhog.service;

import com.rajbhog.dto.response.MonthEndPayrollStatusResponse;

public interface MonthEndPayrollService {
    MonthEndPayrollStatusResponse getCurrentMonthPayrollStatus();
    MonthEndPayrollStatusResponse approveCurrentMonthPayroll(String adminEmail);
    void processHourlyPayrollCheck();
}
