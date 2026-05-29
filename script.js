document.addEventListener('DOMContentLoaded', () => {
    const form = document.getElementById('epf-form');
    let epfChart = null;

    // Currency Formatter
    const formatCurrency = (value) => {
        return new Intl.NumberFormat('en-IN', {
            style: 'currency',
            currency: 'INR',
            maximumFractionDigits: 0
        }).format(value);
    };

    const calculateEPF = (e) => {
        e.preventDefault();

        // Get Input Values
        const currentBalance = parseFloat(document.getElementById('current-balance').value);
        const currentAge = parseInt(document.getElementById('current-age').value);
        const monthlySalary = parseFloat(document.getElementById('monthly-salary').value);
        const employeeContribPct = parseFloat(document.getElementById('employee-contrib').value) / 100;
        const vpfContribPct = parseFloat(document.getElementById('vpf-contrib').value) / 100;
        const employerContribPct = parseFloat(document.getElementById('employer-contrib').value) / 100;
        const salaryHikePct = parseFloat(document.getElementById('salary-increase').value) / 100;
        const interestRatePct = parseFloat(document.getElementById('interest-rate').value) / 100;
        const targetAmount = parseFloat(document.getElementById('target-amount').value);

        if (currentAge >= 60) {
            alert('Current age must be less than 60.');
            return;
        }

        let balance = currentBalance;
        let salary = monthlySalary;
        let totalContributions = 0;
        let totalInterestEarned = 0;
        
        const yearlyData = [];

        for (let age = currentAge; age <= 60; age++) {
            if (age === currentAge) {
                // Initialize the start year (year 0, no contributions yet, just starting balance)
                // Actually, let's start contributions from the current year itself
            }

            // Calculations for the year
            const yearlyEmployeeContrib = salary * employeeContribPct * 12;
            const yearlyVpfContrib = salary * vpfContribPct * 12;
            const yearlyEmployerContrib = salary * employerContribPct * 12;
            const totalYearlyContrib = yearlyEmployeeContrib + yearlyVpfContrib + yearlyEmployerContrib;

            // According to standard calculations requested:
            // Add yearly contribution to EPF balance.
            // Apply EPF interest annually: interest = (opening balance + contributions) × interest rate
            const interest = (balance + totalYearlyContrib) * interestRatePct;
            
            balance = balance + totalYearlyContrib + interest;

            totalContributions += totalYearlyContrib;
            totalInterestEarned += interest;

            yearlyData.push({
                age: age,
                salary: salary,
                employeeContrib: yearlyEmployeeContrib,
                vpfContrib: yearlyVpfContrib,
                employerContrib: yearlyEmployerContrib,
                totalContrib: totalYearlyContrib,
                interest: interest,
                balance: balance
            });

            // Increase salary for next year
            salary = salary * (1 + salaryHikePct);
        }

        updateUI(yearlyData, totalContributions, totalInterestEarned, targetAmount);
    };

    const updateUI = (data, totalContrib, totalInterest, targetAmount) => {
        const finalBalance = data[data.length - 1].balance;

        // Update Summary Cards
        document.getElementById('summary-final-amount').innerText = formatCurrency(finalBalance);
        document.getElementById('summary-total-contrib').innerText = formatCurrency(totalContrib);
        document.getElementById('summary-total-interest').innerText = formatCurrency(totalInterest);

        const targetCard = document.getElementById('target-status-card');
        const targetStatusText = document.getElementById('summary-target-status');

        targetCard.classList.remove('success', 'danger');
        if (finalBalance >= targetAmount) {
            targetCard.classList.add('success');
            targetStatusText.innerText = 'Achieved 🎉';
        } else {
            targetCard.classList.add('danger');
            const shortfall = targetAmount - finalBalance;
            targetStatusText.innerText = `Short by ${formatCurrency(shortfall)}`;
        }

        // Update Table
        const tbody = document.querySelector('#results-table tbody');
        tbody.innerHTML = '';
        data.forEach(row => {
            const tr = document.createElement('tr');
            tr.innerHTML = `
                <td>${row.age}</td>
                <td>${formatCurrency(row.salary)}</td>
                <td>${formatCurrency(row.employeeContrib)}</td>
                <td>${formatCurrency(row.vpfContrib)}</td>
                <td>${formatCurrency(row.employerContrib)}</td>
                <td>${formatCurrency(row.totalContrib)}</td>
                <td>${formatCurrency(row.interest)}</td>
                <td style="font-weight: 600; color: var(--accent-color);">${formatCurrency(row.balance)}</td>
            `;
            tbody.appendChild(tr);
        });

        // Update Chart
        renderChart(data);
    };

    const renderChart = (data) => {
        const ctx = document.getElementById('epfChart').getContext('2d');
        
        const labels = data.map(d => `Age ${d.age}`);
        const balances = data.map(d => d.balance);

        if (epfChart) {
            epfChart.destroy();
        }

        Chart.defaults.color = '#94a3b8';
        Chart.defaults.font.family = 'Inter';

        epfChart = new Chart(ctx, {
            type: 'line',
            data: {
                labels: labels,
                datasets: [{
                    label: 'EPF Balance',
                    data: balances,
                    borderColor: '#3b82f6',
                    backgroundColor: 'rgba(59, 130, 246, 0.1)',
                    borderWidth: 3,
                    fill: true,
                    tension: 0.4,
                    pointBackgroundColor: '#8b5cf6',
                    pointBorderColor: '#fff',
                    pointHoverBackgroundColor: '#fff',
                    pointHoverBorderColor: '#8b5cf6',
                    pointRadius: 4,
                    pointHoverRadius: 6
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                    legend: {
                        display: false
                    },
                    tooltip: {
                        backgroundColor: 'rgba(15, 23, 42, 0.9)',
                        titleColor: '#f8fafc',
                        bodyColor: '#f8fafc',
                        borderColor: 'rgba(255,255,255,0.1)',
                        borderWidth: 1,
                        padding: 12,
                        callbacks: {
                            label: function(context) {
                                let label = context.dataset.label || '';
                                if (label) {
                                    label += ': ';
                                }
                                if (context.parsed.y !== null) {
                                    label += new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(context.parsed.y);
                                }
                                return label;
                            }
                        }
                    }
                },
                scales: {
                    y: {
                        beginAtZero: false,
                        grid: {
                            color: 'rgba(255, 255, 255, 0.05)'
                        },
                        ticks: {
                            callback: function(value, index, values) {
                                if (value >= 10000000) {
                                    return '₹' + (value / 10000000).toFixed(1) + ' Cr';
                                } else if (value >= 100000) {
                                    return '₹' + (value / 100000).toFixed(1) + ' L';
                                }
                                return '₹' + value;
                            }
                        }
                    },
                    x: {
                        grid: {
                            display: false
                        }
                    }
                },
                interaction: {
                    intersect: false,
                    mode: 'index',
                },
            }
        });
    };

    form.addEventListener('submit', calculateEPF);

    document.getElementById('reset-btn').addEventListener('click', () => {
        form.reset();
        form.dispatchEvent(new Event('submit'));
    });

    document.getElementById('download-btn').addEventListener('click', () => {
        const table = document.getElementById('results-table');
        let csvContent = "";
        
        // Loop through all table rows
        for (let i = 0; i < table.rows.length; i++) {
            let row = [], cols = table.rows[i].querySelectorAll("td, th");
            
            for (let j = 0; j < cols.length; j++) {
                // Strip currency symbol and commas to format as clean numbers for Excel
                let data = cols[j].innerText.replace(/₹/g, '').replace(/,/g, '').trim();
                row.push('"' + data + '"');
            }
            csvContent += row.join(",") + "\n";
        }
        
        // Create Blob and trigger download
        const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
        const link = document.createElement("a");
        if (link.download !== undefined) {
            const url = URL.createObjectURL(blob);
            link.setAttribute("href", url);
            link.setAttribute("download", "EPF_Projection_Data.csv");
            link.style.visibility = 'hidden';
            document.body.appendChild(link);
            link.click();
            document.body.removeChild(link);
        }
    });

    document.getElementById('theme-toggle').addEventListener('click', () => {
        document.body.classList.toggle('light-theme');
        
        // Update Chart.js default colors for the current theme
        if (document.body.classList.contains('light-theme')) {
            Chart.defaults.color = '#475569';
        } else {
            Chart.defaults.color = '#888888';
        }
        
        // Re-calculate and re-draw chart to apply new colors
        form.dispatchEvent(new Event('submit'));
    });

    // Initial calculation on load
    form.dispatchEvent(new Event('submit'));
});
