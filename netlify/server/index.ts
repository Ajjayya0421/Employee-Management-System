import { Hono } from "hono";
import { HTTPException } from "hono/http-exception";
import { and, asc, desc, eq, gte, ilike, lte } from "drizzle-orm";
import type { Config } from "@netlify/server";
import { db } from "../../db/index.ts";
import { employees } from "../../db/schema.ts";

type Employee = typeof employees.$inferSelect;

const app = new Hono().basePath("/api/v1/employees");

const toDto = (e: Employee) => ({ ...e, bsalary: Number(e.bsalary) });
const bad = (message: string) => new HTTPException(400, { message });
const today = () => new Date().toISOString().slice(0, 10);
const isIsoDate = (v: unknown): v is string =>
  typeof v === "string" && /^\d{4}-\d{2}-\d{2}$/.test(v) && !Number.isNaN(Date.parse(v));

function parseId(raw: string) {
  const id = Number(raw);
  if (!Number.isInteger(id) || id < 1) throw bad("Employee id must be a positive integer");
  return id;
}

// Mirrors the validation rules from the original Spring Boot EmployeeDTO.
function validate(body: any) {
  const errors: string[] = [];
  const empName = typeof body?.empName === "string" ? body.empName.trim() : "";
  if (!empName) errors.push("empName: Employee name is required");
  else if (empName.length > 100) errors.push("empName: Employee name must be at most 100 characters");
  else if (!/^[\p{L} .'-]+$/u.test(empName))
    errors.push("empName: Name can contain letters, spaces, apostrophes, dots and hyphens only");

  const doj = body?.doj;
  if (!isIsoDate(doj)) errors.push("doj: Date of joining is required (YYYY-MM-DD)");
  else if (doj > today()) errors.push("doj: Date of joining cannot be in the future");

  const gender = body?.gender;
  if (!["Male", "Female", "Other"].includes(gender)) errors.push("gender: Gender must be Male, Female or Other");

  const salary = Number(body?.bsalary);
  if (body?.bsalary === undefined || body?.bsalary === null || body?.bsalary === "" || !Number.isFinite(salary))
    errors.push("bsalary: Basic salary is required");
  else if (salary < 0.01) errors.push("bsalary: Basic salary must be greater than zero");
  else if (salary >= 1e8 || Math.round(salary * 100) !== salary * 100)
    errors.push("bsalary: Salary supports up to 8 integer digits and 2 decimal places");

  if (errors.length) throw bad(errors.join("; "));
  return { empName, doj: doj as string, gender: gender as string, bsalary: salary.toFixed(2) };
}

async function readJson(c: any) {
  try {
    return await c.req.json();
  } catch {
    throw bad("Request body or parameter has an invalid format");
  }
}

app.get("/", async (c) => {
  const rows = await db.select().from(employees).orderBy(asc(employees.empNo));
  return c.json(rows.map(toDto));
});

app.post("/", async (c) => {
  const values = validate(await readJson(c));
  const [saved] = await db.insert(employees).values(values).returning();
  c.header("Location", `/api/v1/employees/${saved.empNo}`);
  return c.json(toDto(saved), 201);
});

app.get("/page", async (c) => {
  const page = Number(c.req.query("page") ?? 0);
  const size = Number(c.req.query("size") ?? 10);
  if (!Number.isInteger(page) || !Number.isInteger(size) || page < 0 || size < 1 || size > 100)
    throw bad("page must be 0 or greater and size must be between 1 and 100");
  const all = await db.select().from(employees).orderBy(asc(employees.empNo));
  const content = all.slice(page * size, page * size + size).map(toDto);
  return c.json({
    content,
    number: page,
    size,
    totalElements: all.length,
    totalPages: Math.ceil(all.length / size),
  });
});

app.get("/reports/prefix", async (c) => {
  const letter = (c.req.query("letter") ?? "").trim();
  if (!letter) throw bad("letter must not be blank");
  const escaped = letter.replace(/[\\%_]/g, (ch) => `\\${ch}`);
  const rows = await db.select().from(employees).where(ilike(employees.empName, `${escaped}%`)).orderBy(asc(employees.empNo));
  return c.json(rows.map(toDto));
});

app.get("/reports/experience", async (c) => {
  const years = Number(c.req.query("years"));
  if (!Number.isInteger(years) || years < 0 || years > 60) throw bad("years must be between 0 and 60");
  const cutoff = new Date();
  cutoff.setUTCFullYear(cutoff.getUTCFullYear() - years);
  const rows = await db
    .select()
    .from(employees)
    .where(lte(employees.doj, cutoff.toISOString().slice(0, 10)))
    .orderBy(asc(employees.empNo));
  return c.json(rows.map(toDto));
});

app.get("/reports/salary", async (c) => {
  const min = Number(c.req.query("minSalary"));
  if (!Number.isFinite(min) || min <= 0) throw bad("minSalary must be greater than zero");
  const rows = await db.select().from(employees).where(gte(employees.bsalary, String(min))).orderBy(asc(employees.empNo));
  return c.json(rows.map(toDto));
});

app.get("/reports/date-range", async (c) => {
  const from = c.req.query("from");
  const to = c.req.query("to");
  if (!isIsoDate(from) || !isIsoDate(to)) throw bad("Both from and to dates are required");
  if (from > to) throw bad("'from' date must be on or before 'to' date");
  const rows = await db
    .select()
    .from(employees)
    .where(and(gte(employees.doj, from), lte(employees.doj, to)))
    .orderBy(desc(employees.doj));
  return c.json(rows.map(toDto));
});

app.get("/:empNo", async (c) => {
  const id = parseId(c.req.param("empNo"));
  const [row] = await db.select().from(employees).where(eq(employees.empNo, id));
  if (!row) throw new HTTPException(404, { message: `Employee not found with id ${id}` });
  return c.json(toDto(row));
});

app.put("/:empNo", async (c) => {
  const id = parseId(c.req.param("empNo"));
  const values = validate(await readJson(c));
  const [row] = await db.update(employees).set(values).where(eq(employees.empNo, id)).returning();
  if (!row) throw new HTTPException(404, { message: `Employee not found with id ${id}` });
  return c.json(toDto(row));
});

app.delete("/:empNo", async (c) => {
  const id = parseId(c.req.param("empNo"));
  const [row] = await db.delete(employees).where(eq(employees.empNo, id)).returning();
  if (!row) throw new HTTPException(404, { message: `Employee not found with id ${id}` });
  return c.body(null, 204);
});

app.notFound((c) => c.json({ status: 404, error: "Not Found", message: "Route not found" }, 404));

app.onError((err, c) => {
  const status = err instanceof HTTPException ? err.status : 500;
  if (status === 500) console.error(err);
  const message = status === 500 ? "Something went wrong on the server" : err.message;
  return c.json({ timestamp: new Date().toISOString(), status, message }, status);
});

export const config: Config = { path: "/api/*" };

export default app;
