require('dotenv').config()
const express = require('express')
const mysql = require('mysql2')
const session = require('express-session')
const path = require('path')
const XLSX = require('xlsx')

const app = express()

const PORT = process.env.PORT || 3000

// ==========================================
// MIDDLEWARE
// ==========================================

app.use(express.json())

app.use(
  express.urlencoded({
    extended: true,
  }),
)

app.use(
  session({
    secret: process.env.SESSION_SECRET,

    resave: false,

    saveUninitialized: false,

    cookie: {
      maxAge: 60 * 60 * 1000,
    },
  }),
)

// ==========================================
// MYSQL CONNECTION
// ==========================================

const db = mysql.createConnection({
  host: process.env.DB_HOST,
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_NAME,
  port: process.env.DB_PORT || 3306,
})

// ==========================================
// DATABASE CONNECTION
// ==========================================

db.connect((error) => {
  if (error) {
    console.error('MySQL connection failed:', error.message)
    return
  }

  console.log('Connected to MySQL successfully!')
})

// ==========================================
// TEST ROUTE
// ==========================================

app.get('/api/test', (req, res) => {
  res.json({
    message: 'Express server is working!',
  })
})

app.get('/api/admin-test', (req, res) => {
  res.json({
    message: 'Admin API route is working!',
  })
})

// ==========================================
// ADMIN LOGIN
// ==========================================

app.post('/api/admin/login', (req, res) => {
  const { username, password } = req.body

  const ADMIN_USERNAME = 'admin'
  const ADMIN_PASSWORD = 'admin123'

  if (username === ADMIN_USERNAME && password === ADMIN_PASSWORD) {
    req.session.isAdmin = true

    return res.json({
      success: true,
      message: 'Login successful',
    })
  }

  res.status(401).json({
    success: false,
    message: 'Incorrect username or password.',
  })
})

// ==========================================
// ADMIN LOGOUT
// ==========================================

app.post('/api/admin/logout', (req, res) => {
  req.session.destroy((error) => {
    if (error) {
      return res.status(500).json({
        message: 'Could not log out.',
      })
    }

    res.json({
      success: true,
    })
  })
})

// ==========================================
// ADMIN AUTHENTICATION MIDDLEWARE
// ==========================================

function requireAdmin(req, res, next) {
  if (req.session && req.session.isAdmin) {
    next()
  } else {
    res.redirect('/admin-login.html')
  }
}

// ==========================================
// PROTECTED ADMIN PAGE
// ==========================================

app.get('/admin.html', requireAdmin, (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'admin.html'))
})

// ==========================================
// SUBMIT SURVEY RESPONSE
// ==========================================

app.post('/api/survey', (req, res) => {
  const data = req.body

  const sql = `
    INSERT INTO survey_responses (

      age_range,
      gender,
      institution_state,
      institution,
      level,

      living_arrangement,
      accommodation_type,
      accommodation_cost,
      accommodation_frequency,

      food_monthly_cost,
      food_source,
      typical_meal_cost,

      transport_mode,
      transport_monthly_cost,
      travel_time,

      data_airtime_cost,
      internet_academic_effect,

      academic_monthly_cost,

      financial_support,
      monthly_available_money,
      budget_sufficient,

      greatest_financial_pressure,
      biggest_challenge

    )

    VALUES (

      ?, ?, ?, ?, ?,
      ?, ?, ?, ?,
      ?, ?, ?,
      ?, ?, ?,
      ?, ?,
      ?,
      ?, ?, ?,
      ?, ?

    )
  `

  const values = [
    data.age_range,
    data.gender,
    data.institution_state,
    data.institution,
    data.level,

    data.living_arrangement,
    data.accommodation_type,
    data.accommodation_cost,
    data.accommodation_frequency,

    data.food_monthly_cost,
    data.food_source,
    data.typical_meal_cost,

    data.transport_mode,
    data.transport_monthly_cost,
    data.travel_time,

    data.data_airtime_cost,
    data.internet_academic_effect,

    data.academic_monthly_cost,

    data.financial_support,
    data.monthly_available_money,
    data.budget_sufficient,

    data.greatest_financial_pressure,
    data.biggest_challenge,
  ]

  db.query(sql, values, (error, result) => {
    if (error) {
      console.error('Database insertion error:', error)

      return res.status(500).json({
        success: false,
        message: 'Unable to save survey response.',
      })
    }

    res.status(201).json({
      success: true,
      message: 'Survey response saved successfully.',
      responseId: result.insertId,
    })
  })
})

// ==========================================
// ADMIN DASHBOARD API
// ==========================================

app.get('/api/admin', async (req, res) => {
  if (!req.session.isAdmin) {
    return res.status(401).json({
      message: 'Unauthorized',
    })
  }

  try {
    const [total] = await db
      .promise()
      .query('SELECT COUNT(*) AS total FROM survey_responses')

    const [male] = await db
      .promise()
      .query(
        "SELECT COUNT(*) AS total FROM survey_responses WHERE gender='Male'",
      )

    const [female] = await db
      .promise()
      .query(
        "SELECT COUNT(*) AS total FROM survey_responses WHERE gender='Female'",
      )

    const [level] = await db.promise().query(`
        SELECT level, COUNT(*) AS total
        FROM survey_responses
        GROUP BY level
        ORDER BY total DESC
        LIMIT 1
      `)

    const [levels] = await db.promise().query(`
        SELECT level, COUNT(*) AS total
        FROM survey_responses
        GROUP BY level
        ORDER BY total DESC
      `)

    const [genders] = await db.promise().query(`
        SELECT gender, COUNT(*) AS total
        FROM survey_responses
        GROUP BY gender
      `)

    const [pressure] = await db.promise().query(`
        SELECT
          greatest_financial_pressure,
          COUNT(*) AS total

        FROM survey_responses

        GROUP BY greatest_financial_pressure

        ORDER BY total DESC
      `)

    const [recent] = await db.promise().query(`
        SELECT
          institution,
          gender,
          level,
          greatest_financial_pressure

        FROM survey_responses

        ORDER BY id DESC

        LIMIT 10
      `)

    res.json({
      total: total[0].total,

      male: male[0].total,

      female: female[0].total,

      topLevel: level[0]?.level || null,

      levels,

      genders,

      pressure,

      recent,
    })
  } catch (error) {
    console.error('Dashboard error:', error)

    res.status(500).json({
      message: 'Dashboard error',
    })
  }
})

// ==========================================
// EXPORT ALL SURVEY RESPONSES AS CSV
// ==========================================

app.get('/api/admin/export/csv', (req, res) => {
  // Make sure only logged-in admins can export data
  if (!req.session.isAdmin) {
    return res.status(401).json({
      success: false,
      message: 'Unauthorized',
    })
  }

  const sql = `
    SELECT *
    FROM survey_responses
    ORDER BY id ASC
  `

  db.query(sql, (error, rows) => {
    if (error) {
      console.error('CSV export error:', error)

      return res.status(500).json({
        success: false,
        message: 'Unable to export survey data.',
      })
    }

    // Get column names directly from the database
    const columns = rows.length ? Object.keys(rows[0]) : ['id']

    // Escape values correctly for CSV
    function escapeCSV(value) {
      if (value === null || value === undefined) {
        return ''
      }

      const stringValue = String(value)

      // If value contains comma, quote or newline,
      // wrap it in double quotes.
      if (
        stringValue.includes(',') ||
        stringValue.includes('"') ||
        stringValue.includes('\n') ||
        stringValue.includes('\r')
      ) {
        return `"${stringValue.replace(/"/g, '""')}"`
      }

      return stringValue
    }

    // Create header row
    const header = columns.map(escapeCSV).join(',')

    // Create data rows
    const dataRows = rows.map((row) => {
      return columns.map((column) => escapeCSV(row[column])).join(',')
    })

    const csv = [header, ...dataRows].join('\r\n')

    // UTF-8 BOM helps Excel display Nigerian characters
    // and other Unicode characters correctly.
    const csvWithBOM = '\uFEFF' + csv

    res.setHeader('Content-Type', 'text/csv; charset=utf-8')

    res.setHeader(
      'Content-Disposition',
      'attachment; filename="nigerian_student_cost_of_living_survey.csv"',
    )

    res.send(csvWithBOM)
  })
})

// ==========================================
// EXPORT ALL SURVEY RESPONSES AS EXCEL
// ==========================================

app.get('/api/admin/export/excel', (req, res) => {
  // Only logged-in admins can export
  if (!req.session.isAdmin) {
    return res.status(401).json({
      success: false,
      message: 'Unauthorized',
    })
  }

  const sql = `
    SELECT *
    FROM survey_responses
    ORDER BY id ASC
  `

  db.query(sql, (error, rows) => {
    if (error) {
      console.error('Excel export error:', error)

      return res.status(500).json({
        success: false,
        message: 'Unable to export survey data.',
      })
    }

    try {
      // Convert database rows into an Excel worksheet
      const worksheet = XLSX.utils.json_to_sheet(rows)

      // Create workbook
      const workbook = XLSX.utils.book_new()

      // Add worksheet
      XLSX.utils.book_append_sheet(workbook, worksheet, 'Survey Responses')

      // Generate Excel file in memory
      const excelBuffer = XLSX.write(workbook, {
        type: 'buffer',
        bookType: 'xlsx',
      })

      res.setHeader(
        'Content-Type',
        'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      )

      res.setHeader(
        'Content-Disposition',
        'attachment; filename="nigerian_student_cost_of_living_survey.xlsx"',
      )

      res.send(excelBuffer)
    } catch (excelError) {
      console.error('Excel creation error:', excelError)

      res.status(500).json({
        success: false,
        message: 'Unable to create Excel file.',
      })
    }
  })
})

// ==========================================
// STATIC WEBSITE FILES
// ==========================================

app.use(express.static('public'))

// ==========================================
// START SERVER
// ==========================================

app.listen(PORT, () => {
  console.log(`Server running at http://localhost:${PORT}`)
})
