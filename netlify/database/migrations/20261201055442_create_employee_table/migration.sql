CREATE TABLE "employee" (
	"emp_no" serial PRIMARY KEY,
	"emp_name" varchar(100) NOT NULL,
	"doj" date NOT NULL,
	"gender" varchar(10) NOT NULL,
	"bsalary" numeric(10,2) NOT NULL,
	CONSTRAINT "chk_employee_salary" CHECK ("bsalary" > 0),
	CONSTRAINT "chk_employee_gender" CHECK ("gender" IN ('Male', 'Female', 'Other'))
);
