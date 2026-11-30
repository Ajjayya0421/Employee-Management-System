package com.mini.employee.service.impl;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import com.mini.employee.dto.EmployeeDTO;
import com.mini.employee.entity.Employee;
import com.mini.employee.exception.ResourceNotFoundException;
import com.mini.employee.repository.EmployeeRepository;
import com.mini.employee.service.EmployeeService;

@Service
@Transactional
public class EmployeeServiceImpl implements EmployeeService {
    private final EmployeeRepository repository;
    public EmployeeServiceImpl(EmployeeRepository repository) { this.repository = repository; }

    @Override public EmployeeDTO addEmployee(EmployeeDTO dto) {
        Employee employee = toEntity(dto);
        employee.setEmpNo(null);
        return toDto(repository.save(employee));
    }

    @Override @Transactional(readOnly = true)
    public Page<EmployeeDTO> getEmployeesPage(Pageable pageable) {
        return repository.findAll(pageable).map(this::toDto);
    }

    @Override @Transactional(readOnly = true)
    public List<EmployeeDTO> getAllEmployees() {
        return repository.findAll().stream().map(this::toDto).toList();
    }

    @Override @Transactional(readOnly = true)
    public EmployeeDTO getEmployeeById(Long empNo) { return toDto(findEmployee(empNo)); }

    @Override public EmployeeDTO updateEmployee(Long empNo, EmployeeDTO dto) {
        Employee employee = findEmployee(empNo);
        employee.setEmpName(dto.getEmpName().trim());
        employee.setDoj(dto.getDoj());
        employee.setGender(dto.getGender());
        employee.setBsalary(dto.getBsalary());
        return toDto(repository.save(employee));
    }

    @Override public void deleteEmployee(Long empNo) { repository.delete(findEmployee(empNo)); }

    @Override @Transactional(readOnly = true)
    public List<EmployeeDTO> getEmployeesByPrefix(String prefix) {
        if (prefix == null || prefix.isBlank()) throw new IllegalArgumentException("letter must not be blank");
        return repository.findByEmpNameStartingWithIgnoreCase(prefix.trim())
                .stream().map(this::toDto).toList();
    }

    @Override @Transactional(readOnly = true)
    public List<EmployeeDTO> getEmployeesByExperience(int years) {
        if (years < 0 || years > 60) throw new IllegalArgumentException("years must be between 0 and 60");
        // Use the day AFTER the cutoff so an employee joining exactly on the cutoff qualifies.
        LocalDate cutoff = LocalDate.now().minusYears(years).plusDays(1);
        return repository.findByDojBefore(cutoff).stream().map(this::toDto).toList();
    }

    @Override @Transactional(readOnly = true)
    public List<EmployeeDTO> getEmployeesByMinimumSalary(BigDecimal minSalary) {
        if (minSalary == null || minSalary.signum() <= 0) throw new IllegalArgumentException("minSalary must be greater than zero");
        return repository.findByBsalaryGreaterThanEqual(minSalary).stream().map(this::toDto).toList();
    }

    @Override @Transactional(readOnly = true)
    public List<EmployeeDTO> getEmployeesByDateRange(LocalDate from, LocalDate to) {
        if (from == null || to == null) throw new IllegalArgumentException("Both from and to dates are required");
        if (from.isAfter(to)) throw new IllegalArgumentException("'from' date must be on or before 'to' date");
        return repository.findByDojBetweenOrderByDojDesc(from, to).stream().map(this::toDto).toList();
    }

    private Employee findEmployee(Long id) {
        if (id == null || id < 1) throw new IllegalArgumentException("Employee ID must be a positive number");
        return repository.findById(id).orElseThrow(() ->
                new ResourceNotFoundException("Employee not found with Empno: " + id));
    }

    private Employee toEntity(EmployeeDTO dto) {
        Employee e = new Employee();
        e.setEmpName(dto.getEmpName().trim());
        e.setDoj(dto.getDoj());
        e.setGender(dto.getGender());
        e.setBsalary(dto.getBsalary());
        return e;
    }

    private EmployeeDTO toDto(Employee e) {
        EmployeeDTO dto = new EmployeeDTO();
        dto.setEmpNo(e.getEmpNo()); dto.setEmpName(e.getEmpName());
        dto.setDoj(e.getDoj()); dto.setGender(e.getGender()); dto.setBsalary(e.getBsalary());
        return dto;
    }
}
