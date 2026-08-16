// ==========================================
// SURVEY VARIABLES
// ==========================================

let currentSection = 1

const totalSections = 8

// ==========================================
// GET HTML ELEMENTS
// ==========================================

const welcomeScreen = document.getElementById('welcomeScreen')

const surveyScreen = document.getElementById('surveyScreen')

const startSurveyButton = document.getElementById('startSurveyButton')

const progressText = document.getElementById('progressText')

const progressBar = document.getElementById('progressBar')

// ==========================================
// START SURVEY
// ==========================================

startSurveyButton.addEventListener('click', function () {
  welcomeScreen.classList.add('hidden')

  surveyScreen.classList.remove('hidden')

  currentSection = 1

  updateProgress()

  window.scrollTo({
    top: 0,
    behavior: 'smooth',
  })
})

// ==========================================
// SHOW SECTION
// ==========================================

function showSection(sectionNumber) {
  const pages = document.querySelectorAll('.survey-page')

  pages.forEach(function (page) {
    page.classList.add('hidden')
  })

  const selectedSection = document.getElementById(`section${sectionNumber}`)

  selectedSection.classList.remove('hidden')

  window.scrollTo({
    top: 0,
    behavior: 'smooth',
  })

  updateProgress()
}

// ==========================================
// NEXT SECTION
// ==========================================

function nextSection() {
  // Get the current section
  const currentSectionElement = document.getElementById(
    `section${currentSection}`,
  )

  // Check if all required questions
  // in this section have been answered
  if (!validateSection(currentSectionElement)) {
    return
  }

  // Don't go beyond Section 8
  if (currentSection < totalSections) {
    currentSection++

    showSection(currentSection)

    window.scrollTo({
      top: 0,
      behavior: 'smooth',
    })
  }
}

function validateSection(section) {
  // Find all required inputs/selects/textareas
  const requiredFields = section.querySelectorAll(
    'input[required], select[required], textarea[required]',
  )

  for (const field of requiredFields) {
    // Radio buttons and checkboxes
    if (field.type === 'radio' || field.type === 'checkbox') {
      const group = section.querySelectorAll(`input[name="${field.name}"]`)

      const checked = [...group].some((input) => input.checked)

      if (!checked) {
        showValidationMessage(
          field,
          'Please select an answer before continuing.',
        )

        return false
      }
    }

    // Normal inputs, select and textarea
    else {
      if (!field.value.trim()) {
        showValidationMessage(
          field,
          'Please answer this question before continuing.',
        )

        return false
      }
    }
  }

  return true
}
// ==========================================
// PREVIOUS SECTION
// ==========================================

function previousSection() {
  if (currentSection > 1) {
    currentSection--

    showSection(currentSection)
  }
}

function showValidationMessage(field, message) {
  // Remove previous messages
  document.querySelectorAll('.validation-message').forEach((messageElement) => {
    messageElement.remove()
  })

  // Create message
  const messageElement = document.createElement('div')

  messageElement.className = 'validation-message'

  messageElement.textContent = message

  // Put message above the field
  field.closest('.question-block, .form-group')?.prepend(messageElement)

  // Bring the question into view
  field.scrollIntoView({
    behavior: 'smooth',
    block: 'center',
  })

  // Focus the field
  field.focus()
}
// ==========================================
// UPDATE PROGRESS
// ==========================================

function updateProgress() {
  progressText.textContent = `Section ${currentSection} of ${totalSections}`

  const percentage = (currentSection / totalSections) * 100

  progressBar.style.width = `${percentage}%`
}

// ==========================================
// FINISH BASIC SECTIONS
// ==========================================

function finishBasicSections() {
  alert(
    'Great! Sections 1–4 are complete. We will add the remaining sections next.',
  )
}
// ==========================================
// SUBMIT SURVEY
// ==========================================

// ==========================================
// SUBMIT SURVEY
// ==========================================

async function submitSurvey() {
  const section8 = document.getElementById('section8')

  // Validate Section 8
  if (!validateSection(section8)) {
    return
  }

  const form = document.getElementById('surveyForm')

  const formData = new FormData(form)

  const data = Object.fromEntries(formData.entries())

  console.log('Survey data:', data)

  // Continue with your existing fetch code...

  try {
    const response = await fetch('/api/survey', {
      method: 'POST',

      headers: {
        'Content-Type': 'application/json',
      },

      body: JSON.stringify(data),
    })

    const result = await response.json()

    if (response.ok) {
      showSuccessScreen()

      console.log('Survey successfully submitted:', result)
    } else {
      alert('Something went wrong: ' + result.message)
    }
  } catch (error) {
    console.error('Submission error:', error)

    alert(
      'Unable to submit your response. ' +
        'Please check that the server is running.',
    )
  }
}
// ==========================================
// SHOW SUCCESS SCREEN
// ==========================================

function showSuccessScreen() {
  document.getElementById('surveyForm').classList.add('hidden')

  document.getElementById('successScreen').classList.remove('hidden')

  setTimeout(() => {
    goHome()
  }, 8000)
}
// ==========================================
// GO HOME
// ==========================================

function goHome() {
  window.location.href = '/'
}
// ==========================================
// START ANOTHER RESPONSE
// ==========================================

function startAnotherResponse() {
  window.location.reload()
}
