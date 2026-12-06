
(() => {

    'use strict';

    const API = '/api/v1/employees';

    const $ = (id) => document.getElementById(id);

    const modal = new bootstrap.Modal($('employeeModal'));

    let employees = [];

    let page = 0;

    const pageSize = 8;

    let filtered = false;


    // ========================================
    // COMMON FUNCTIONS
    // ========================================

    const money = (value) => new Intl.NumberFormat('en-IN', {
        style: 'currency',
        currency: 'INR',
        maximumFractionDigits: 2
    }).format(Number(value || 0));


    const safe = (value) => String(value ?? '').replace(/[&<>"']/g, c => ({
        '&': '&amp;',
        '<': '&lt;',
        '>': '&gt;',
        '"': '&quot;',
        "'": '&#39;'
    }[c]));


    // Get today's local date (YYYY-MM-DD)
    function getTodayDate() {

        const today = new Date();

        const year = today.getFullYear();

        const month = String(today.getMonth() + 1).padStart(2, '0');

        const day = String(today.getDate()).padStart(2, '0');

        return `${year}-${month}-${day}`;

    }


    // ========================================
    // EMPLOYEE NAME VALIDATION
    // ========================================

    $('empName').addEventListener('input', function () {

        // Allow only A-Z and a-z
        this.value = this.value.replace(/[^A-Za-z]/g, '');

    });


    // ========================================
    // DATE OF JOINING VALIDATION
    // ========================================

    // Prevent tomorrow and future dates
    $('doj').max = getTodayDate();

    $('doj').addEventListener('change', function () {

        const today = getTodayDate();

        this.max = today;

        if (this.value > today) {

            this.setCustomValidity(
                'Future joining dates are not allowed.'
            );

            this.reportValidity();

            this.value = '';

        } else {

            this.setCustomValidity('');

        }

    });


    // ========================================
    // ALERT MESSAGE
    // ========================================

    function alertUser(message, type = 'success') {

        $('alertArea').innerHTML = `
            <div class="alert alert-${type} alert-dismissible fade show"
                 role="alert">

                ${safe(message)}

                <button type="button"
                        class="btn-close"
                        data-bs-dismiss="alert"
                        aria-label="Close">
                </button>

            </div>
        `;

    }


    // ========================================
    // API REQUEST
    // ========================================

    async function request(url, options = {}) {

        const response = await fetch(url, {
            headers: {
                'Content-Type': 'application/json',
                ...(options.headers || {})
            },
            ...options
        });

        if (response.status === 204) return null;

        const data = await response.json().catch(() => ({}));

        if (!response.ok) {

            throw new Error(
                data.message ||
                data.error ||
                `Request failed (${response.status})`
            );

        }

        return data;

    }


    // ========================================
    // DASHBOARD SUMMARY
    // ========================================

    function updateStats(rows) {

        $('totalCount').textContent = rows.length;

        const avg = rows.length
            ? rows.reduce((sum, e) => sum + Number(e.bsalary), 0) / rows.length
            : 0;

        $('averageSalary').textContent =
            rows.length ? money(avg) : '—';

        const latest = rows
            .map(e => e.doj)
            .filter(Boolean)
            .sort()
            .reverse()[0];

        $('latestJoin').textContent = latest || '—';

    }


    // ========================================
    // DISPLAY EMPLOYEE RECORDS
    // ========================================

    function render() {

        const start = page * pageSize;

        const visible = employees.slice(start, start + pageSize);

        $('employeeRows').innerHTML = visible.length
            ? visible.map(e => `

                <tr>

                    <td class="text-secondary">
                        #${safe(e.empNo)}
                    </td>

                    <td>
                        <div class="fw-semibold">
                            ${safe(e.empName)}
                        </div>
                        <small class="text-secondary">
                            Employee
                        </small>
                    </td>

                    <td>${safe(e.doj)}</td>

                    <td>${safe(e.gender)}</td>

                    <td class="text-end fw-semibold">
                        ${money(e.bsalary)}
                    </td>

                    <td class="text-end text-nowrap">

                        <button class="btn btn-sm btn-outline-primary action-btn me-1"
                                data-action="edit"
                                data-id="${safe(e.empNo)}">
                            Edit
                        </button>

                        <button class="btn btn-sm btn-outline-danger action-btn"
                                data-action="delete"
                                data-id="${safe(e.empNo)}">
                            Delete
                        </button>

                    </td>

                </tr>

            `).join('')

            : `
                <tr>
                    <td colspan="6"
                        class="text-center empty-state">
                        No employee records found.
                    </td>
                </tr>
            `;

        $('resultCount').textContent =
            `${employees.length} record(s)`;

        $('prevPage').disabled = page === 0;

        $('nextPage').disabled =
            start + pageSize >= employees.length;

        updateStats(employees);

    }


    // ========================================
    // LOAD ALL EMPLOYEES
    // ========================================

    async function loadAll() {

        try {

            filtered = false;

            page = 0;

            employees = await request(API);

            render();

        } catch (error) {

            alertUser(error.message, 'danger');

        }

    }


    // ========================================
    // OPEN ADD / EDIT EMPLOYEE FORM
    // ========================================

    function openForm(employee = null) {

        $('employeeForm').reset();

        $('employeeForm').classList.remove('was-validated');

        $('empNo').value = employee?.empNo ?? '';

        $('employeeModalTitle').textContent =
            employee ? 'Update employee' : 'Add employee';

        $('empName').value = employee?.empName ?? '';

        $('doj').value = employee?.doj ?? '';

        // Set today's date as maximum joining date
        $('doj').max = getTodayDate();

        $('doj').setCustomValidity('');

        // Select the existing gender when editing
        document.querySelectorAll('input[name="gender"]').forEach(radio => {

            radio.checked =
                radio.value === (employee?.gender ?? '');

        });

        $('bsalary').value = employee?.bsalary ?? '';

        modal.show();

    }


    // ========================================
    // SAVE / UPDATE EMPLOYEE
    // ========================================

    async function save(event) {

        event.preventDefault();

        const form = $('employeeForm');

        // Recheck joining date before submission
        const today = getTodayDate();

        $('doj').max = today;

        $('doj').setCustomValidity(
            $('doj').value && $('doj').value > today
                ? 'Future date is not allowed'
                : ''
        );

        // Validate employee name
        $('empName').setCustomValidity(
            /^[A-Za-z]+$/.test($('empName').value)
                ? ''
                : 'Only uppercase and lowercase letters are allowed.'
        );

        // Validate salary
        $('bsalary').setCustomValidity(
            Number($('bsalary').value) > 0
                ? ''
                : 'Salary must be positive'
        );

        // Check form validation
        if (!form.checkValidity()) {

            form.classList.add('was-validated');

            return;

        }

        const id = $('empNo').value;

        // Read selected gender radio button
        const selectedGender = document.querySelector(
            'input[name="gender"]:checked'
        );

        const body = {

            empName: $('empName').value.trim(),

            doj: $('doj').value,

            gender: selectedGender ? selectedGender.value : '',

            bsalary: Number($('bsalary').value)

        };


        const button = $('saveEmployeeBtn');

        button.disabled = true;

        button.textContent = 'Saving…';


        try {

            await request(
                id
                    ? `${API}/${encodeURIComponent(id)}`
                    : API,
                {
                    method: id ? 'PUT' : 'POST',
                    body: JSON.stringify(body)
                }
            );

            modal.hide();

            alertUser(
                id
                    ? 'Employee updated successfully.'
                    : 'Employee added successfully.'
            );

            await loadAll();

        } catch (error) {

            alertUser(error.message, 'danger');

        } finally {

            button.disabled = false;

            button.textContent = 'Save employee';

        }

    }


    // ========================================
    // RUN REPORTS
    // ========================================

    async function runReport(path, params) {

        try {

            const query = new URLSearchParams(params);

            employees = await request(
                `${API}/reports/${path}?${query.toString()}`
            );

            page = 0;

            filtered = true;

            render();

            alertUser(
                `Report loaded: ${employees.length} matching record(s).`,
                'info'
            );

        } catch (error) {

            alertUser(error.message, 'danger');

        }

    }


    // ========================================
    // BUTTON EVENT LISTENERS
    // ========================================

    $('addEmployeeBtn').addEventListener('click', () => openForm());

    $('employeeForm').addEventListener('submit', save);


    // ========================================
    // EDIT AND DELETE EMPLOYEES
    // ========================================

    $('employeeRows').addEventListener('click', async (event) => {

        const button = event.target.closest('button[data-action]');

        if (!button) return;

        const id = button.dataset.id;

        const action = button.dataset.action;

        const employee = employees.find(
            e => String(e.empNo) === String(id)
        );


        if (action === 'edit' && employee) {

            openForm(employee);

        }


        if (
            action === 'delete' &&
            confirm(
                `Delete employee ${employee?.empName || id}? This cannot be undone.`
            )
        ) {

            try {

                await request(
                    `${API}/${encodeURIComponent(id)}`,
                    { method: 'DELETE' }
                );

                alertUser('Employee deleted successfully.');

                await loadAll();

            } catch (error) {

                alertUser(error.message, 'danger');

            }

        }

    });


    // ========================================
    // EXPORT PDF
    // ========================================

    $('exportPdfBtn').addEventListener('click', () => {

        if (!employees.length) {

            return alertUser(
                'No employee records to export.',
                'warning'
            );

        }

        const popup = window.open('', '_blank');

        if (!popup) {

            return alertUser(
                'Allow pop-ups to print or save the PDF report.',
                'warning'
            );

        }

        const rows = employees.map(e => `

            <tr>

                <td>${safe(e.empNo)}</td>

                <td>${safe(e.empName)}</td>

                <td>${safe(e.doj)}</td>

                <td>${safe(e.gender)}</td>

                <td>${money(e.bsalary)}</td>

            </tr>

        `).join('');


        popup.document.open();

        popup.document.write(`

            <!doctype html>

            <html lang="en">

            <head>

                <meta charset="utf-8">

                <title>Employee Report</title>

                <style>

                    body {
                        font-family: Arial, sans-serif;
                        margin: 30px;
                        color: #172b4d;
                    }

                    table {
                        border-collapse: collapse;
                        width: 100%;
                    }

                    th, td {
                        border: 1px solid #bbb;
                        padding: 9px;
                        text-align: left;
                    }

                    th {
                        background: #eef4ff;
                    }

                    .toolbar {
                        margin-bottom: 20px;
                    }

                    button, a {
                        padding: 8px 12px;
                        margin-right: 10px;
                    }

                    @media print {
                        .toolbar {
                            display: none;
                        }

                        body {
                            margin: 10px;
                        }
                    }

                </style>

            </head>

            <body>

                <div class="toolbar">

                    <button onclick="window.print()">
                        Print / Save as PDF
                    </button>

                    <a href="/" target="_self">
                        Back to Home
                    </a>

                </div>

                <h1>Employee Management System — Report</h1>

                <p>
                    Generated: ${safe(new Date().toLocaleString('en-IN'))}
                    | Records: ${employees.length}
                </p>

                <table>

                    <thead>

                        <tr>
                            <th>Empno</th>
                            <th>EmpName</th>
                            <th>DoJ</th>
                            <th>Gender</th>
                            <th>Bsalary</th>
                        </tr>

                    </thead>

                    <tbody>
                        ${rows}
                    </tbody>

                </table>

            </body>

            </html>

        `);

        popup.document.close();

        popup.focus();

    });


    // ========================================
    // REFRESH AND CLEAR FILTERS
    // ========================================

    $('refreshBtn').addEventListener('click', loadAll);


    $('clearFiltersBtn').addEventListener('click', () => {

        $('searchName').value = '';

        $('minSalary').value = '';

        loadAll();

    });


    // ========================================
    // SEARCH AND SALARY FILTER
    // ========================================

    $('applyFiltersBtn').addEventListener('click', async () => {

        try {

            const all = await request(API);

            const name = $('searchName').value.trim().toLowerCase();

            const min = $('minSalary').value === ''
                ? null
                : Number($('minSalary').value);

            if (
                min !== null &&
                (!Number.isFinite(min) || min < 0)
            ) {

                throw new Error(
                    'Minimum salary must be zero or greater.'
                );

            }

            employees = all.filter(e =>

                (!name || e.empName.toLowerCase().includes(name)) &&

                (min === null || Number(e.bsalary) >= min)

            );

            page = 0;

            filtered = true;

            render();

        } catch (error) {

            alertUser(error.message, 'danger');

        }

    });


    // ========================================
    // PREFIX REPORT
    // ========================================

    $('prefixReportBtn').addEventListener('click', () => {

        const letter = $('prefixLetter').value.trim();

        if (!letter) {

            return alertUser(
                'Enter the starting letter.',
                'warning'
            );

        }

        runReport('prefix', { letter });

    });


    // ========================================
    // EXPERIENCE REPORT
    // ========================================

    $('experienceReportBtn').addEventListener('click', () => {

        const years = Number($('experienceYears').value);

        if (
            !Number.isInteger(years) ||
            years < 0 ||
            years > 60
        ) {

            return alertUser(
                'Enter experience years from 0 to 60.',
                'warning'
            );

        }

        runReport('experience', {
            years: String(years)
        });

    });


    // ========================================
    // SALARY REPORT
    // ========================================

    $('salaryReportBtn').addEventListener('click', () => {

        const salary = Number($('reportSalary').value);

        if (!Number.isFinite(salary) || salary <= 0) {

            return alertUser(
                'Enter a minimum salary greater than zero.',
                'warning'
            );

        }

        runReport('salary', {
            minSalary: String(salary)
        });

    });


    // ========================================
    // JOINING DATE REPORT
    // ========================================

    $('dateReportBtn').addEventListener('click', () => {

        const from = $('fromDate').value;

        const to = $('toDate').value;

        if (!from || !to) {

            return alertUser(
                'Select both date range values.',
                'warning'
            );

        }

        if (from > to) {

            return alertUser(
                'From date must be on or before To date.',
                'warning'
            );

        }

        runReport('date-range', { from, to });

    });


    // ========================================
    // PAGINATION
    // ========================================

    $('prevPage').addEventListener('click', () => {

        if (page > 0) {

            page--;

            render();

        }

    });


    $('nextPage').addEventListener('click', () => {

        if ((page + 1) * pageSize < employees.length) {

            page++;

            render();

        }

    });


    // ========================================
    // INITIAL LOAD
    // ========================================

    loadAll();

})();
