import { pgTable, serial, varchar, date, numeric, check } from "drizzle-orm/pg-core";
import { sql } from "drizzle-orm";

export const employees = pgTable(
  "employee",
  {
    empNo: serial("emp_no").primaryKey(),
    empName: varchar("emp_name", { length: 100 }).notNull(),
    doj: date("doj", { mode: "string" }).notNull(),
    gender: varchar("gender", { length: 10 }).notNull(),
    bsalary: numeric("bsalary", { precision: 10, scale: 2 }).notNull(),
  },
  (t) => [
    check("chk_employee_salary", sql`${t.bsalary} > 0`),
    check("chk_employee_gender", sql`${t.gender} IN ('Male', 'Female', 'Other')`),
  ],
);
