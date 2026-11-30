package com.mini.employee.controller;

import java.math.BigDecimal;
import java.net.URI;
import java.time.LocalDate;
import java.util.List;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.servlet.support.ServletUriComponentsBuilder;
import com.mini.employee.dto.EmployeeDTO;
import com.mini.employee.service.EmployeeService;
import jakarta.validation.Valid;

@RestController
@RequestMapping("/api/v1/employees")
public class EmployeeController {
    private final EmployeeService service;
    public EmployeeController(EmployeeService service) { this.service = service; }

    @PostMapping
    public ResponseEntity<EmployeeDTO> add(@Valid @RequestBody EmployeeDTO dto) {
        EmployeeDTO saved = service.addEmployee(dto);
        URI location = ServletUriComponentsBuilder.fromCurrentRequest().path("/{id}")
                .buildAndExpand(saved.getEmpNo()).toUri();
        return ResponseEntity.created(location).body(saved);
    }

    @GetMapping public ResponseEntity<List<EmployeeDTO>> all() {
        return ResponseEntity.ok(service.getAllEmployees());
    }

    @GetMapping("/page")
    public ResponseEntity<Page<EmployeeDTO>> page(
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int size) {
        if (page < 0 || size < 1 || size > 100) {
            throw new IllegalArgumentException("page must be 0 or greater and size must be between 1 and 100");
        }
        return ResponseEntity.ok(service.getEmployeesPage(
                PageRequest.of(page, size, Sort.by("empNo").ascending())));
    }

    @GetMapping("/{empNo}") public ResponseEntity<EmployeeDTO> one(@PathVariable Long empNo) {
        return ResponseEntity.ok(service.getEmployeeById(empNo));
    }

    @PutMapping("/{empNo}") public ResponseEntity<EmployeeDTO> update(
            @PathVariable Long empNo, @Valid @RequestBody EmployeeDTO dto) {
        return ResponseEntity.ok(service.updateEmployee(empNo, dto));
    }

    @DeleteMapping("/{empNo}") public ResponseEntity<Void> delete(@PathVariable Long empNo) {
        service.deleteEmployee(empNo);
        return ResponseEntity.noContent().build();
    }

    @GetMapping("/reports/prefix") public ResponseEntity<List<EmployeeDTO>> prefix(@RequestParam String letter) {
        return ResponseEntity.ok(service.getEmployeesByPrefix(letter));
    }

    @GetMapping("/reports/experience") public ResponseEntity<List<EmployeeDTO>> experience(@RequestParam int years) {
        return ResponseEntity.ok(service.getEmployeesByExperience(years));
    }

    @GetMapping("/reports/salary") public ResponseEntity<List<EmployeeDTO>> salary(@RequestParam BigDecimal minSalary) {
        return ResponseEntity.ok(service.getEmployeesByMinimumSalary(minSalary));
    }

    @GetMapping("/reports/date-range") public ResponseEntity<List<EmployeeDTO>> dateRange(
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate from,
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate to) {
        return ResponseEntity.ok(service.getEmployeesByDateRange(from, to));
    }
}
