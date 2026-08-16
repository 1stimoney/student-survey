async function loadDashboard() {
  const response = await fetch('/api/admin')

  const data = await response.json()

  document.getElementById('totalResponses').textContent = data.total

  document.getElementById('maleCount').textContent = data.male

  document.getElementById('femaleCount').textContent = data.female

  document.getElementById('topLevel').textContent = data.topLevel || '-'

  // ==========================================
  // GENDER CHART
  // ==========================================

  const genderLabels = data.genders.map((item) => item.gender)

  const genderValues = data.genders.map((item) => item.total)

  new Chart(document.getElementById('genderChart'), {
    type: 'doughnut',

    data: {
      labels: genderLabels,

      datasets: [
        {
          data: genderValues,
        },
      ],
    },

    options: {
      responsive: true,

      plugins: {
        legend: {
          position: 'bottom',
        },
      },
    },
  })

  // ==========================================
  // LEVEL CHART
  // ==========================================

  const levelLabels = data.levels.map((item) => item.level)

  const levelValues = data.levels.map((item) => item.total)

  new Chart(document.getElementById('levelChart'), {
    type: 'bar',

    data: {
      labels: levelLabels,

      datasets: [
        {
          label: 'Students',

          data: levelValues,
        },
      ],
    },

    options: {
      responsive: true,

      scales: {
        y: {
          beginAtZero: true,

          ticks: {
            precision: 0,
          },
        },
      },
    },
  })

  // ==========================================
  // FINANCIAL PRESSURE CHART
  // ==========================================

  const pressureLabels = data.pressure.map(
    (item) => item.greatest_financial_pressure,
  )

  const pressureValues = data.pressure.map((item) => item.total)

  new Chart(document.getElementById('pressureChart'), {
    type: 'bar',

    data: {
      labels: pressureLabels,

      datasets: [
        {
          label: 'Students',

          data: pressureValues,
        },
      ],
    },

    options: {
      indexAxis: 'y',

      responsive: true,

      scales: {
        x: {
          beginAtZero: true,

          ticks: {
            precision: 0,
          },
        },
      },
    },
  })

  // Financial pressure
  const pressure = document.getElementById('pressureList')

  pressure.innerHTML = ''

  data.pressure.forEach((item) => {
    pressure.innerHTML += `
            <p style="display:flex;justify-content:space-between;padding:10px 0;border-bottom:1px solid #eee">
                <span>${item.greatest_financial_pressure}</span>
                <strong>${item.total}</strong>
            </p>
        `
  })

  // Recent responses
  const table = document.getElementById('responseTable')

  table.innerHTML = ''

  data.recent.forEach((student) => {
    table.innerHTML += `
            <tr>
                <td>${student.institution}</td>
                <td>${student.gender}</td>
                <td>${student.level}</td>
                <td>${student.greatest_financial_pressure}</td>
            </tr>
        `
  })
}

loadDashboard()

async function logout() {
  await fetch('/api/admin/logout', {
    method: 'POST',
  })

  window.location.href = '/admin-login.html'
}

// ==========================================
// EXPORT CSV
// ==========================================

function exportCSV() {
  window.location.href = '/api/admin/export/csv'
}

// ==========================================
// EXPORT EXCEL
// ==========================================

function exportExcel() {
  window.location.href = '/api/admin/export/excel'
}
