package com.mini.employee.service;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import com.mini.employee.dto.EmployeeDTO;

public interface EmployeeService {
    EmployeeDTO addEmployee(EmployeeDTO dto);
    List<EmployeeDTO> getAllEmployees();
    Page<EmployeeDTO> getEmployeesPage(Pageable pageable);
    EmployeeDTO getEmployeeById(Long empNo);
    EmployeeDTO updateEmployee(Long empNo, EmployeeDTO dto);
    void deleteEmployee(Long empNo);
    List<EmployeeDTO> getEmployeesByPrefix(String letter);
    List<EmployeeDTO> getEmployeesByExperience(int years);
    List<EmployeeDTO> getEmployeesByMinimumSalary(BigDecimal minSalary);
    List<EmployeeDTO> getEmployeesByDateRange(LocalDate from, LocalDate to);
}
