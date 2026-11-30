package com.mini.employee.repository;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;
import com.mini.employee.entity.Employee;

@Repository
public interface EmployeeRepository extends JpaRepository<Employee, Long> {
    List<Employee> findByEmpNameStartingWithIgnoreCase(String letter);
    List<Employee> findByDojBefore(LocalDate cutoffDate);
    List<Employee> findByBsalaryGreaterThanEqual(BigDecimal salary);
    List<Employee> findByDojBetweenOrderByDojDesc(LocalDate from, LocalDate to);
}
