CREATE DATABASE IF NOT EXISTS employee_db;
USE employee_db;

CREATE TABLE IF NOT EXISTS Employee (
    Empno INT PRIMARY KEY AUTO_INCREMENT,
    EmpName VARCHAR(100) NOT NULL,
    DoJ DATE NOT NULL,
    Gender VARCHAR(10) NOT NULL,
    Bsalary DECIMAL(10,2) NOT NULL,
    CONSTRAINT chk_employee_salary CHECK (Bsalary > 0),
    CONSTRAINT chk_employee_gender CHECK (Gender IN ('Male', 'Female', 'Other'))
);

-- Optional sample rows for demo (uncomment if you need demo data)
-- INSERT INTO Employee (EmpName, DoJ, Gender, Bsalary) VALUES
-- ('Ajjayya', '2022-06-15', 'Male', 35000.00),
-- ('Rahul', '2023-01-10', 'Male', 30000.00);
