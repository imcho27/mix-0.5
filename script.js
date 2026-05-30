/* ================================================================
   DV VISA PATHWAY HELPER — script.js
   All interactivity, navigation, validation, and summary logic.

   PRIVACY NOTE:
   No data is saved to localStorage, sessionStorage, cookies,
   or any server. Everything lives only in the state object below
   and disappears when the tab is closed or Safe Exit is clicked.
   ================================================================ */


/* ----------------------------------------------------------------
   1. STATE OBJECT
   One central object holds all user answers while the page is open.
   Each property is set by collectAnswers() after each step.
   Nothing here is ever sent anywhere or stored permanently.
   ---------------------------------------------------------------- */

const state = {};
state.pathway = '';


/* ----------------------------------------------------------------
   2. LABEL LOOKUP TABLES
   These convert stored values (e.g. "physical") into readable
   sentences (e.g. "Physical abuse") used in the summary output.
   To add a new option: add a matching entry in the HTML dropdown
   or checkbox, then add the same key + label here.
   ---------------------------------------------------------------- */

const visaTypeLabels = {
    'spouse-civil-partner':    'Spouse or Civil Partner Visa',
    'unmarried-partner':       'Unmarried Partner Visa',
    'fiance':                  'Fiancé(e) Visa',
    'leave-to-remain-partner': 'Leave to Remain as a Partner',
    'refugee':                 'Refugee or Humanitarian Protection',
    'student':                 'Student Visa',
    'work-visa':               'Work Visa',
    'visitor':                 'Visitor Visa',
    'eea-eu':                  'EU / EEA Settlement Scheme (Pre-Settled or Settled Status)',
    'no-leave':                'No current leave / overstayed',
    'other':                   'Other',
    'not-sure':                'Not sure'
};

const locationLabels = {
    'inside-uk': 'Inside the UK',
    'overseas':  'Overseas (outside the UK)',
    'not-sure':  'Not sure'
};

const abuseTypeLabels = {
    'physical':            'Physical abuse',
    'emotional':           'Emotional or psychological abuse',
    'financial':           'Financial or economic abuse',
    'coercive-control':    'Coercive control',
    'sexual':              'Sexual abuse',
    'immigration-control': 'Immigration-related abuse (e.g. threats to report to the Home Office)',
    'digital':             'Digital or online abuse (e.g. monitoring devices or accounts)',
    'threats':             'Threats or intimidation',
    'isolation':           'Isolation from family or friends',
    'other':               'Other',
    'prefer-not-to-say':   'Prefer not to say'
};

const evidenceLabels = {
    'police-report':      'Police report or crime reference number',
    'medical-records':    'Medical records or GP notes',
    'injunction':         'Injunction or restraining order',
    'social-services':    'Social services letter or referral',
    'refuge-letter':      'Letter from a refuge or shelter',
    'dv-support-letter':  'Letter from a domestic abuse support organisation',
    'witness-statements': 'Witness statements from family or friends',
    'messages':           'Screenshots or records of threatening messages',
    'counsellor-letter':  'Letter from a counsellor or therapist',
    'no-evidence':        'No evidence currently available',
    'contact-details':    'Phone numbers or email addresses of the person threatening you',
    'platform-reports':   'Reports made to social media platforms',
    'url-links':          'URL links where content was shared online',
    'diary':              'A diary or notes of what happened and when',
    'told-school':        'Told a teacher, counsellor or safeguarding lead'
};

const monthNames = [
    '', 'January', 'February', 'March', 'April', 'May', 'June',
    'July', 'August', 'September', 'October', 'November', 'December'
];


/* ----------------------------------------------------------------
   3. SAFE EXIT
   Immediately clears the state object and redirects the browser
   to google.co.uk using window.location.replace() so the Back
   button cannot return to this tool.
   ---------------------------------------------------------------- */

function safeExit() {
    // Remove every property from the in-memory state object
    Object.keys(state).forEach(function(k) { delete state[k]; });

    // Replace current page so it is removed from browser history
    window.location.replace('https://www.google.co.uk');
}


/* ----------------------------------------------------------------
   4. STEP NAVIGATION
   showStep()        — makes one section visible, hides all others
   updateProgressBar() — updates the progress bar and step label
   nextStep()        — validates then advances to the next step
   prevStep()        — goes back one step without validating
   ---------------------------------------------------------------- */

const TOTAL_STEPS = 6; // Steps 1–6 (support page is outside this count)

// Makes the requested step (1–6), 'welcome', or 'support' page visible.
// Hides every other section first.
function showStep(stepNumber) {
    // Hide all step sections
    var allSections = document.querySelectorAll('.step-section');
    allSections.forEach(function(section) {
        section.classList.remove('active');
    });

    if (stepNumber === 'landing') {
        document.getElementById('landing-page').classList.add('active');
        document.getElementById('progress-container').style.display = 'none';

    } else if (stepNumber === 'welcome') {
        // Show the welcome / safety notice page
        updateWelcomeContent();
        document.getElementById('welcome-page').classList.add('active');
        // Hide progress bar — user has not entered a numbered step yet
        document.getElementById('progress-container').style.display = 'none';

    } else if (stepNumber === 'blackmail') {
        document.getElementById('blackmail-mini-step').classList.add('active');
        document.getElementById('progress-container').style.display = 'none';

    } else if (stepNumber === 'support') {
        // Show the local support page (DV / blackmail pathway)
        document.getElementById('support-page').classList.add('active');
        // Keep progress bar visible and at 100%
        document.getElementById('progress-container').style.display = 'block';
        updateProgressBar(6);

    } else if (stepNumber === 'support-student') {
        // Show the student support page
        document.getElementById('support-page-student').classList.add('active');
        document.getElementById('progress-container').style.display = 'block';
        updateProgressBar(6);

    } else if (stepNumber === 'support-blackmail') {
        // Show the blackmail support page
        document.getElementById('support-page-blackmail').classList.add('active');
        document.getElementById('progress-container').style.display = 'block';
        updateProgressBar(6);

    } else {
        // Show the numbered step (1–6)
        // Make progress bar visible in case it was hidden on welcome page
        document.getElementById('progress-container').style.display = 'block';
        var target = document.getElementById('step-' + stepNumber);
        if (target) {
            if (stepNumber === 3) {
                updateStep3PathwayFields();
            }
            if (stepNumber === 4) {
                updateStep4PathwayFields();
            }
            if (stepNumber === 5) {
                updateStep5PathwayFields();
            }
            target.classList.add('active');
            updateProgressBar(stepNumber);
        }
    }

    // Always scroll back to the top when changing steps
    window.scrollTo({ top: 0, behavior: 'smooth' });
}

// Sets the width of the progress bar and the step label text.
// stepNumber should be 1–6.
function updateProgressBar(stepNumber) {
    var fill    = document.getElementById('progress-bar-fill');
    var label   = document.getElementById('step-label');
    var percent = Math.round((stepNumber / TOTAL_STEPS) * 100);

    fill.style.width = percent + '%';

    if (stepNumber < TOTAL_STEPS) {
        label.textContent = 'Step ' + stepNumber + ' of ' + TOTAL_STEPS;
    } else {
        label.textContent = 'Summary complete';
    }
}

function selectPathway(type) {
    state.pathway = type;
    showStep('welcome');
}

function updateWelcomeContent() {
    var heading = document.getElementById('welcome-hero-heading');
    var bullet1 = document.getElementById('welcome-bullet-1');
    var bullet2 = document.getElementById('welcome-bullet-2');
    var bullet3 = document.getElementById('welcome-bullet-3');

    if (!heading || !bullet1 || !bullet2 || !bullet3) return;

    if (state.pathway === 'blackmail') {
        heading.textContent = 'You Are Not Alone. Help Is Here.';
        bullet1.textContent = 'Identify what type of threat or blackmail you are experiencing';
        bullet2.textContent = 'Understand what steps you can take';
        bullet3.textContent = 'Find specialist support services for your situation';
        return;
    }

    if (state.pathway === 'student') {
        heading.textContent = 'This Is A Safe Space';
        bullet1.textContent = 'Understand what is happening to you';
        bullet2.textContent = 'Find out what support is available';
        bullet3.textContent = 'No visa issue needed to use this tool';
        return;
    }

    heading.textContent = 'Understand Your Immigration Options';
    bullet1.textContent = 'Create a simple DV case summary to share with a solicitor';
    bullet2.textContent = 'Understand your visa options without describing specific incidents';
    bullet3.textContent = 'Find local support services near you';
}

// Called by the Start button on the welcome page.
// Checks that the user has ticked the agreement checkbox.
// If not ticked: shows an error message and stays on the welcome page.
// If ticked: clears the error and moves to Step 1.
// Note: error is handled directly here because the welcome error uses
// id="error-welcome", not the "error-step-N" pattern used by showError().
function startTool() {
    var agreed  = document.getElementById('welcome-agree').checked;
    var errorEl = document.getElementById('error-welcome');

    if (!agreed) {
        errorEl.textContent = 'Please confirm you understand this tool is information only before continuing.';
        errorEl.classList.add('visible');
        // Scroll the error into view on small screens
        errorEl.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
        return;
    }

    // Checkbox is ticked — clear any error and go to Step 1
    errorEl.textContent = '';
    errorEl.classList.remove('visible');
    if (state.pathway === 'blackmail') {
        showStep('blackmail');
    } else if (state.pathway === 'student') {
        showStep(3);
    } else {
        showStep(1);
    }
}


// Called by the Next button on each step.
// Validates first — if invalid, stops and shows an error.
// If valid, saves answers to state and moves forward.
function nextStep(currentStep) {
    if (currentStep === 'blackmail') {
        collectAnswers('blackmail');
        showStep(3);
        return;
    }

    var isValid = validateStep(currentStep);
    if (!isValid) return; // Do not advance if validation fails

    collectAnswers(currentStep); // Save this step's answers into state

    if (currentStep === 5) {
        // Step 5 is the last question step — generate summary then show Step 6
        generateSummary();
        showStep(6);
    } else {
        showStep(currentStep + 1);
    }
}

// Called by the Back button on each step.
// Does not validate — user is allowed to go back freely.
function prevStep(currentStep) {
    if (state.pathway === 'blackmail' && currentStep === 3) {
        showStep('blackmail');
        return;
    }

    if (state.pathway === 'student' && currentStep === 3) {
        showStep('welcome');
        return;
    }

    if (currentStep > 1) {
        showStep(currentStep - 1);
    }
}


/* ----------------------------------------------------------------
   5. VALIDATION — ONE FUNCTION PER STEP
   Each function returns true (pass) or false (fail).
   On failure it displays a message using showError().
   validateStep() is the single entry point — it calls the right one.
   ---------------------------------------------------------------- */

function validateStep(stepNumber) {
    switch (stepNumber) {
        case 1: return validateStep1();
        case 2: return validateStep2();
        case 3: return validateStep3();
        case 4: return validateStep4();
        case 5: return validateStep5();
        default: return true;
    }
}

// Displays an error message paragraph below the form on a given step.
function showError(stepNumber, message) {
    var el = document.getElementById('error-step-' + stepNumber);
    if (el) {
        el.textContent = message;
        el.classList.add('visible');
        // Scroll the error into view so the user sees it on mobile
        el.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }
}

// Clears and hides the error message for a given step.
function clearError(stepNumber) {
    var el = document.getElementById('error-step-' + stepNumber);
    if (el) {
        el.textContent = '';
        el.classList.remove('visible');
    }
}

// Step 1: visa type must be chosen AND location must be selected.
function validateStep1() {
    clearError(1);

    var visaType = document.getElementById('visa-type').value;
    var location = document.querySelector('input[name="location"]:checked');

    if (!visaType) {
        showError(1, 'Please select your most recent visa or permission to stay.');
        return false;
    }
    if (!location) {
        showError(1, 'Please tell us whether you are applying from inside the UK or overseas.');
        return false;
    }
    return true;
}

// Step 2: both yes/no questions must be answered.
function validateStep2() {
    clearError(2);

    var breakdown  = document.querySelector('input[name="relationship-breakdown"]:checked');
    var abuseCause = document.querySelector('input[name="abuse-caused-breakdown"]:checked');

    if (!breakdown) {
        showError(2, 'Please answer whether your relationship has permanently broken down.');
        return false;
    }
    if (!abuseCause) {
        showError(2, 'Please answer whether domestic abuse contributed to the breakdown.');
        return false;
    }
    return true;
}

// Step 3: at least one abuse type must be checked.
function validateStep3() {
    clearError(3);

    var checked = document.querySelectorAll('input[name="abuse-type"]:checked');
    if (checked.length === 0) {
        showError(3, 'Please select at least one option, or choose "I prefer not to say".');
        return false;
    }
    return true;
}

// Step 4: at least one evidence option must be checked.
function validateStep4() {
    clearError(4);

    var evidence = document.querySelectorAll('input[name="evidence"]:checked');
    if (evidence.length === 0) {
        showError(4, 'Please select at least one evidence option, or select "I do not have any evidence at the moment".');
        return false;
    }
    return true;
}

// Step 5: yes/no questions about current situation.
// None are strictly required — the user may not be safe or ready
// to answer every question. We clear any leftover error and allow
// the step to proceed.
function validateStep5() {
    clearError(5);
    return true;
}


/* ----------------------------------------------------------------
   6. COLLECT ANSWERS INTO STATE
   Called after each step is validated.
   Reads the current form values and stores them in the state object.
   ---------------------------------------------------------------- */

function collectAnswers(stepNumber) {

    if (stepNumber === 'blackmail') {
        var blackmailBoxes = document.querySelectorAll('input[name="blackmail-type"]:checked');
        state.blackmailTypes = Array.from(blackmailBoxes).map(function(cb) { return cb.value; });
    }

    if (stepNumber === 1) {
        state.visaType = document.getElementById('visa-type').value;
        var locationEl = document.querySelector('input[name="location"]:checked');
        state.location = locationEl ? locationEl.value : '';
    }

    if (stepNumber === 2) {
        var breakdownEl  = document.querySelector('input[name="relationship-breakdown"]:checked');
        var abuseCauseEl = document.querySelector('input[name="abuse-caused-breakdown"]:checked');
        state.relationshipBreakdown = breakdownEl  ? breakdownEl.value  : '';
        state.abuseCausedBreakdown  = abuseCauseEl ? abuseCauseEl.value : '';
    }

    if (stepNumber === 3) {
        var abuseBoxes = document.querySelectorAll('input[name="abuse-type"]:checked');
        state.abuseTypes = Array.from(abuseBoxes).map(function(cb) { return cb.value; });
    }

    if (stepNumber === 4) {
        // Step 4 collects evidence checkboxes only
        var evidenceBoxes = document.querySelectorAll('input[name="evidence"]:checked');
        state.evidence = Array.from(evidenceBoxes).map(function(cb) { return cb.value; });
    }

    if (stepNumber === 5) {
        // Step 5 collects current situation yes/no questions
        var livingEl   = document.querySelector('input[name="still-living-with-abuser"]:checked');
        var worriedEl  = state.pathway === 'dv'
            ? document.querySelector('input[name="worried-abuser-finds-out"]:checked')
            : null;
        var urgentEl   = document.querySelector('input[name="urgent-help"]:checked');
        var ukviEl     = document.querySelector('input[name="ukvi-access"]:checked');
        var childrenEl = document.querySelector('input[name="has-children"]:checked');
        var hoEl       = state.pathway === 'dv'
            ? document.querySelector('input[name="home-office-contact"]:checked')
            : null;

        state.stillLivingWithAbuser = livingEl   ? livingEl.value   : '';
        state.worriedAbuserFindsOut = worriedEl  ? worriedEl.value  : '';
        state.urgentHelp            = urgentEl   ? urgentEl.value   : '';
        state.ukviAccess            = ukviEl     ? ukviEl.value     : '';
        state.hasChildren           = childrenEl ? childrenEl.value : '';
        state.homeOfficeContact     = hoEl       ? hoEl.value       : '';

        // Children follow-up — only collected if user selected Yes
        if (state.hasChildren === 'yes') {
            state.childrenCount      = document.getElementById('children-count').value || 'Not specified';
            var under18El            = document.querySelector('input[name="children-under-18"]:checked');
            var disabilityEl         = document.querySelector('input[name="children-disability"]:checked');
            state.childrenUnder18    = under18El    ? under18El.value    : 'Not answered';
            state.childrenDisability = disabilityEl ? disabilityEl.value : 'Not answered';
        }

        // Visa expiry
        state.visaExpiryMonth = state.pathway === 'dv' ? document.getElementById('visa-expiry-month').value : '';
        state.visaExpiryYear  = state.pathway === 'dv' ? document.getElementById('visa-expiry-year').value : '';
    }
}


/* ----------------------------------------------------------------
   7. CHILDREN QUESTIONS TOGGLE
   Called by onclick on the Yes / No radios in Step 4.
   Shows or hides the follow-up block inside #children-questions.
   ---------------------------------------------------------------- */

function showChildrenQuestions() {
    document.getElementById('children-questions').style.display = 'block';
}

function hideChildrenQuestions() {
    document.getElementById('children-questions').style.display = 'none';
}

function updateStep5PathwayFields() {
    var abuserFindsOutBlock = document.getElementById('dv-only-abuser-finds-out');
    var visaExpiryBlock = document.getElementById('dv-only-visa-expiry');
    var homeOfficeBlock = document.getElementById('dv-only-home-office-contact');
    var ukviBlock = document.getElementById('dv-only-ukvi-access');
    var childrenBlock = document.getElementById('children-question-group');
    var showDvOnlyFields = state.pathway === 'dv';

    if (abuserFindsOutBlock) {
        abuserFindsOutBlock.style.display = showDvOnlyFields ? '' : 'none';
    }

    if (visaExpiryBlock) {
        visaExpiryBlock.style.display = showDvOnlyFields ? '' : 'none';
    }

    if (homeOfficeBlock) {
        homeOfficeBlock.style.display = showDvOnlyFields ? '' : 'none';
    }

    if (ukviBlock) {
        ukviBlock.style.display = showDvOnlyFields ? '' : 'none';
    }

    if (childrenBlock) {
        childrenBlock.style.display = state.pathway === 'student' ? 'none' : '';
    }

    if (showDvOnlyFields) return;

    document.getElementById('visa-expiry-month').value = '';
    document.getElementById('visa-expiry-year').value = '';

    var homeOfficeEls = document.querySelectorAll('input[name="home-office-contact"]');
    homeOfficeEls.forEach(function(el) {
        el.checked = false;
    });

    var abuserFindsOutEls = document.querySelectorAll('input[name="worried-abuser-finds-out"]');
    abuserFindsOutEls.forEach(function(el) {
        el.checked = false;
    });

    state.visaExpiryMonth = '';
    state.visaExpiryYear = '';
    state.homeOfficeContact = '';
    state.worriedAbuserFindsOut = '';

    var ukviEls = document.querySelectorAll('input[name="ukvi-access"]');
    ukviEls.forEach(function(el) { el.checked = false; });
    state.ukviAccess = '';

    if (state.pathway === 'student') {
        var hasChildrenEls = document.querySelectorAll('input[name="has-children"]');
        hasChildrenEls.forEach(function(el) { el.checked = false; });
        document.getElementById('children-questions').style.display = 'none';
        state.hasChildren = '';
    }

    var livingInput = document.querySelector('input[name="still-living-with-abuser"]');
    if (livingInput) {
        var livingLabelEl = livingInput.closest('.form-group').querySelector('label');
        if (livingLabelEl) {
            if (state.pathway === 'blackmail') {
                livingLabelEl.textContent = 'Are you still in contact with the person threatening you?';
            } else if (state.pathway === 'student') {
                livingLabelEl.textContent = 'Are you still living with or seeing the person who is hurting you?';
            } else {
                livingLabelEl.textContent = 'Are you still living with the abuser?';
            }
        }
    }
}


function updateStep3PathwayFields() {
    var checkboxGroup = document.querySelector('#step-3 .checkbox-group');
    if (!checkboxGroup) return;

    /* Capture original HTML once, before any manipulation */
    if (defaultAbuseHTML === null) {
        defaultAbuseHTML = checkboxGroup.innerHTML;
    }

    if (state.pathway === 'blackmail') {
        /* Restore first — handles student → blackmail transitions where
           the student innerHTML replaced the original and the IDs are gone */
        checkboxGroup.innerHTML = defaultAbuseHTML;
        var ids = ['abuse-type-immigration', 'abuse-type-digital', 'abuse-type-threats'];
        ids.forEach(function(id) {
            var el = document.getElementById(id);
            if (!el) return;
            el.style.display = 'none';
            var cb = el.querySelector('input[type="checkbox"]');
            if (cb) cb.checked = false;
        });

    } else if (state.pathway === 'student') {
        checkboxGroup.innerHTML =
            '<label class="checkbox-label">' +
                '<input type="checkbox" name="abuse-type" value="physical">' +
                'Someone is physically hurting you' +
            '</label>' +
            '<label class="checkbox-label">' +
                '<input type="checkbox" name="abuse-type" value="emotional">' +
                'Someone is saying things to upset, scare or control you' +
            '</label>' +
            '<label class="checkbox-label">' +
                '<input type="checkbox" name="abuse-type" value="financial">' +
                'Someone is controlling your money or belongings' +
            '</label>' +
            '<label class="checkbox-label">' +
                '<input type="checkbox" name="abuse-type" value="coercive-control">' +
                'Someone is controlling what you do, who you see or how you act' +
            '</label>' +
            '<label class="checkbox-label">' +
                '<input type="checkbox" name="abuse-type" value="sexual">' +
                'Sexual abuse or being pressured into something sexual' +
            '</label>' +
            '<label class="checkbox-label">' +
                '<input type="checkbox" name="abuse-type" value="digital">' +
                'Online abuse — monitoring your phone, accounts or messages' +
            '</label>' +
            '<label class="checkbox-label">' +
                '<input type="checkbox" name="abuse-type" value="threats">' +
                'Threats or intimidation' +
            '</label>' +
            '<label class="checkbox-label">' +
                '<input type="checkbox" name="abuse-type" value="isolation">' +
                'Being cut off from friends or family' +
            '</label>' +
            '<label class="checkbox-label">' +
                '<input type="checkbox" name="abuse-type" value="other">' +
                'Something else' +
            '</label>' +
            '<label class="checkbox-label">' +
                '<input type="checkbox" name="abuse-type" value="prefer-not-to-say">' +
                'I prefer not to say' +
            '</label>';

    } else {
        checkboxGroup.innerHTML = defaultAbuseHTML;
    }
}

function updateStep4PathwayFields() {
    var checkboxGroup = document.querySelector('#step-4 .checkbox-group');
    if (!checkboxGroup) return;

    /* Capture original HTML once, before any manipulation */
    if (defaultEvidenceHTML === null) {
        defaultEvidenceHTML = checkboxGroup.innerHTML;
    }

    if (state.pathway === 'blackmail') {
        checkboxGroup.innerHTML =
            '<label class="checkbox-label">' +
                '<input type="checkbox" name="evidence" value="messages">' +
                'Screenshots or records of threatening messages' +
            '</label>' +
            '<label class="checkbox-label">' +
                '<input type="checkbox" name="evidence" value="social-media-profiles">' +
                'Screenshots of social media profiles or usernames' +
            '</label>' +
            '<label class="checkbox-label">' +
                '<input type="checkbox" name="evidence" value="contact-details">' +
                'Phone numbers or email addresses of the person threatening you' +
            '</label>' +
            '<label class="checkbox-label">' +
                '<input type="checkbox" name="evidence" value="payment-records">' +
                'Bank statements or payment records' +
            '</label>' +
            '<label class="checkbox-label">' +
                '<input type="checkbox" name="evidence" value="call-logs">' +
                'Call logs or voicemails' +
            '</label>' +
            '<label class="checkbox-label">' +
                '<input type="checkbox" name="evidence" value="platform-reports">' +
                'Reports made to social media platforms' +
            '</label>' +
            '<label class="checkbox-label">' +
                '<input type="checkbox" name="evidence" value="url-links">' +
                'URL links where content was shared online' +
            '</label>' +
            '<label class="checkbox-label">' +
                '<input type="checkbox" name="evidence" value="police-report">' +
                'Police report or crime reference number' +
            '</label>' +
            '<label class="checkbox-label">' +
                '<input type="checkbox" name="evidence" value="witness-statements">' +
                'Witness statements from family or friends' +
            '</label>' +
            '<label class="checkbox-label">' +
                '<input type="checkbox" name="evidence" value="medical-records">' +
                'Medical records or GP notes' +
            '</label>' +
            '<label class="checkbox-label">' +
                '<input type="checkbox" name="evidence" value="no-evidence">' +
                'I do not have any evidence at the moment' +
            '</label>';
    } else if (state.pathway === 'student') {
        checkboxGroup.innerHTML =
            '<label class="checkbox-label">' +
                '<input type="checkbox" name="evidence" value="messages">' +
                'Screenshots of messages or posts' +
            '</label>' +
            '<label class="checkbox-label">' +
                '<input type="checkbox" name="evidence" value="diary">' +
                'A diary or notes of what happened and when' +
            '</label>' +
            '<label class="checkbox-label">' +
                '<input type="checkbox" name="evidence" value="social-media-profiles">' +
                'Screenshots of social media profiles or usernames' +
            '</label>' +
            '<label class="checkbox-label">' +
                '<input type="checkbox" name="evidence" value="url-links">' +
                'URL links where content was posted' +
            '</label>' +
            '<label class="checkbox-label">' +
                '<input type="checkbox" name="evidence" value="platform-reports">' +
                'Reports made to the app or website' +
            '</label>' +
            '<label class="checkbox-label">' +
                '<input type="checkbox" name="evidence" value="witness-statements">' +
                'Told a friend, family member or someone who saw what happened' +
            '</label>' +
            '<label class="checkbox-label">' +
                '<input type="checkbox" name="evidence" value="police-report">' +
                'Police report or crime reference number' +
            '</label>' +
            '<label class="checkbox-label">' +
                '<input type="checkbox" name="evidence" value="told-school">' +
                'Told a teacher, counsellor or safeguarding lead' +
            '</label>' +
            '<label class="checkbox-label">' +
                '<input type="checkbox" name="evidence" value="no-evidence">' +
                'I do not have any evidence at the moment' +
            '</label>';
    } else {
        checkboxGroup.innerHTML = defaultEvidenceHTML;
    }
}


/* ----------------------------------------------------------------
   8. SUMMARY HELPER FUNCTIONS
   Small reusable functions that build HTML strings for the summary.
   ---------------------------------------------------------------- */

// Converts raw radio values into readable Yes / No / Not sure text.
function yesNo(value) {
    if (value === 'yes')      return 'Yes';
    if (value === 'no')       return 'No';
    if (value === 'unsure')   return 'Not sure';
    if (value === 'not-sure') return 'Not sure';
    return value || 'Not answered';
}

// Wraps a title and body HTML into a styled summary section card.
function summarySection(title, bodyHTML) {
    return (
        '<div class="summary-section">' +
            '<div class="summary-section-title">' + title + '</div>' +
            '<div class="summary-section-body">' + bodyHTML + '</div>' +
        '</div>'
    );
}

// Creates a single label + value row for inside a summary section.
function summaryRow(label, value) {
    return (
        '<div class="summary-row">' +
            '<span class="summary-label">' + label + '</span>' +
            '<span class="summary-value">' + value + '</span>' +
        '</div>'
    );
}

// Formats the visa expiry month + year into a readable string.
function formatVisaExpiry() {
    var month = state.visaExpiryMonth;
    var year  = state.visaExpiryYear;

    if (!month && !year)       return 'Not provided';
    if (year === 'dont-know')  return 'Not known';
    if (!month || !year)       return 'Partially provided';

    return monthNames[parseInt(month, 10)] + ' ' + year;
}

// Returns true if the visa expires within 3 months from today.
// Used to decide whether to show the urgent timeline warning.
function visaExpiringSoon() {
    var year  = state.visaExpiryYear;
    var month = state.visaExpiryMonth;

    if (!year || !month || year === 'dont-know') return false;

    var expiry          = new Date(parseInt(year, 10), parseInt(month, 10) - 1, 1);
    var today           = new Date();
    var threeMonthsAway = new Date(today.getFullYear(), today.getMonth() + 3, today.getDate());

    return expiry <= threeMonthsAway;
}


/* ----------------------------------------------------------------
   9. GENERATE SUMMARY
   Builds a compact at-a-glance preview + personalised key guidance
   and injects them into #summary-output.
   Called automatically when the user reaches Step 6.
   ---------------------------------------------------------------- */

function buildSummaryPreview() {
    var visaType = visaTypeLabels[state.visaType] || state.visaType || 'Not provided';
    var location = locationLabels[state.location] || state.location || 'Not provided';

    var abuseText;
    if (!state.abuseTypes || state.abuseTypes.length === 0) {
        abuseText = 'Not provided';
    } else if (state.abuseTypes.includes('prefer-not-to-say')) {
        abuseText = 'Prefer not to say';
    } else if (state.abuseTypes.length === 1) {
        abuseText = abuseTypeLabels[state.abuseTypes[0]] || state.abuseTypes[0];
    } else {
        abuseText = state.abuseTypes.length + ' types indicated';
    }

    var evidenceText;
    if (!state.evidence || state.evidence.length === 0) {
        evidenceText = 'Not provided';
    } else if (state.evidence.includes('no-evidence')) {
        evidenceText = 'No evidence currently held';
    } else if (state.evidence.length === 1) {
        evidenceText = evidenceLabels[state.evidence[0]] || state.evidence[0];
    } else {
        evidenceText = state.evidence.length + ' items held';
    }

    var expiryText = formatVisaExpiry();
    if (state.pathway === 'dv' && visaExpiringSoon()) {
        expiryText = expiryText + ' — expiring very soon, seek legal advice promptly';
    } else if (state.urgentHelp === 'yes') {
        expiryText = expiryText + ' — urgent housing or financial support may be needed';
    }

    function previewRow(label, value) {
        return (
            '<div class="summary-preview-item">' +
                '<span class="summary-preview-label">' + label + '</span>' +
                '<span class="summary-preview-value">' + value  + '</span>' +
            '</div>'
        );
    }

    var rows = '';
    if (state.pathway !== 'student') {
        rows += previewRow('Visa / permission held', visaType);
    }
    rows += previewRow('Applying from',          location);
    rows += previewRow('Abuse indicated',        abuseText);
    rows += previewRow('Evidence held',          evidenceText);
    if (state.pathway === 'dv') {
        rows += previewRow('Visa / leave expiry', expiryText);
    }

    return (
        '<div class="summary-preview">' +
            '<div class="summary-preview-heading">Your Summary at a Glance</div>' +
            rows +
        '</div>'
    );
}

/* ----------------------------------------------------------------
   9b. EVIDENCE SNAPSHOT BUILDER
   Returns a compact card summarising the user's evidence position
   based on the count of selected evidence items.
   No strength assessments. No eligibility judgements.
   ---------------------------------------------------------------- */

function buildEvidenceSnapshot() {
    /* Filter out the 'no-evidence' sentinel — count real items only */
    var realEvidence = state.evidence
        ? state.evidence.filter(function(e) { return e !== 'no-evidence'; })
        : [];
    var evidenceCount = realEvidence.length;

    var heading, text;

    if (evidenceCount === 0) {
        heading = 'Evidence position needs review';
        text =
            'Your answers suggest that supporting evidence may still need to be gathered. ' +
            'A personal statement and advice from a qualified adviser may be important.';
    } else if (evidenceCount <= 2) {
        heading = 'Some supporting evidence indicated';
        text =
            'Your answers show some supporting evidence has been identified. ' +
            'It may still be important to explain your situation clearly in a personal statement.';
    } else {
        heading = 'Several evidence items indicated';
        text =
            'Your answers show several types of supporting evidence have been identified. ' +
            'A qualified adviser or solicitor can help organise this evidence clearly.';
    }

    /* Short evidence list — shown only when at least one real item exists */
    var listHTML = '';
    if (realEvidence.length > 0) {
        var displayItems = realEvidence.slice(0, 3);
        var hasMore      = realEvidence.length > 3;

        var items = displayItems.map(function(e) {
            return '<li>' + (evidenceLabels[e] || e) + '</li>';
        }).join('');

        var moreHTML = hasMore
            ? '<p class="evidence-snapshot-more">and other evidence indicated</p>'
            : '';

        listHTML =
            '<p class="evidence-snapshot-label">Evidence indicated</p>' +
            '<ul class="evidence-snapshot-list">' + items + '</ul>' +
            moreHTML;
    }

    return (
        '<div class="evidence-snapshot">' +
            '<div class="evidence-snapshot-heading">' + heading + '</div>' +
            '<p class="evidence-snapshot-text">' + text + '</p>' +
            listHTML +
        '</div>'
    );
}


/* ----------------------------------------------------------------
   9c. URGENT SUPPORT NOTE BUILDER
   Returns an empty string if no urgent triggers are present.
   MVDAC note shown for inside-UK + urgent trigger only.
   Helpline note shown for any urgent trigger regardless of location.
   ---------------------------------------------------------------- */

function buildUrgentSupportNote() {
    var insideUK = state.location === 'inside-uk';
    var urgentTrigger = (
        state.urgentHelp            === 'yes' ||
        state.stillLivingWithAbuser === 'yes' ||
        (state.pathway === 'dv' && state.worriedAbuserFindsOut === 'yes')
    );

    if (!urgentTrigger) {
        return '';
    }

    var innerHTML = '';

    if (insideUK) {
        innerHTML +=
            '<div class="guidance-cards">' +
                '<div class="guidance-card">' +
                    '<div class="guidance-card-title">Urgent support option</div>' +
                    '<div class="guidance-card-text">' +
                        'Because you indicated that you are inside the UK and may need urgent safety, ' +
                        'housing or financial support, you may wish to ask a solicitor or qualified adviser ' +
                        'about the Migrant Victims of Domestic Abuse Concession (MVDAC). ' +
                        'This may provide temporary immigration permission and access to public funds ' +
                        'while longer-term options are considered.' +
                    '</div>' +
                '</div>' +
            '</div>';
    }

    innerHTML +=
        '<p class="helpline-note">' +
            'If you are in immediate danger, call 999. For domestic abuse support, you can contact the ' +
            'National Domestic Abuse Helpline on 0808 2000 247.' +
        '</p>';

    return (
        '<div class="summary-guidance">' +
            innerHTML +
        '</div>'
    );
}


function generateSummary() {
    var html = '';

    /* Compact at-a-glance preview */
    html += buildSummaryPreview();

    /* Evidence snapshot */
    html += buildEvidenceSnapshot();

    /* Urgent support note — only renders when relevant */
    html += buildUrgentSupportNote();

    /* Personalised key guidance cards */
    html += buildKeyGuidance();

    // Write the preview and guidance into the page
    document.getElementById('summary-output').innerHTML = html;

    // Update the right status panel dynamically based on answers
    var status = buildPanelStatus();
    var panel  = document.getElementById('results-panel');
    panel.className = 'panel-status--' + status.level;
    document.querySelector('.results-panel-inner').innerHTML =
        '<div class="results-panel-icon">' + status.icon + '</div>' +
        '<h3 class="results-panel-heading">' + status.heading + '</h3>' +
        '<p class="results-panel-text">' + status.text + '</p>' +
        '<div class="trust-pills">' +
            '<span class="trust-pill">Not legal advice</span>' +
            '<span class="trust-pill">No data stored</span>' +
            '<span class="trust-pill">Use for solicitor/support discussion</span>' +
        '</div>';

    updateResultsForPathway();
}

var defaultResultsContent = {};
var defaultEvidenceHTML   = null;
var defaultAbuseHTML      = null;

function updateResultsForPathway() {
    var heading = document.getElementById('results-main-heading');
    var nextStepsList = document.getElementById('suggested-next-steps-list');
    var panelHeading = document.querySelector('#results-panel .results-panel-heading');
    var supportCta = document.getElementById('results-support-cta');

    if (!defaultResultsContent.nextStepsHTML && nextStepsList) {
        defaultResultsContent.headingText = heading ? heading.textContent : '';
        defaultResultsContent.nextStepsHTML = nextStepsList.innerHTML;
        defaultResultsContent.supportCtaText = supportCta ? supportCta.textContent : '';
    }

    if (state.pathway !== 'student' && state.pathway !== 'blackmail') {
        var insertedSupportCta = document.getElementById('results-support-cta');
        if (insertedSupportCta) {
            insertedSupportCta.remove();
        }

        if (heading && defaultResultsContent.headingText) {
            heading.textContent = defaultResultsContent.headingText;
        }

        if (nextStepsList && defaultResultsContent.nextStepsHTML) {
            nextStepsList.innerHTML = defaultResultsContent.nextStepsHTML;
        }

        return;
    }

    if (state.pathway === 'blackmail') {
        if (heading) {
            heading.textContent = 'Your Support Summary';
        }

        if (nextStepsList) {
            var existingBlackmailCta = document.getElementById('results-support-cta');
            if (existingBlackmailCta) {
                existingBlackmailCta.remove();
            }

            var hasPrivateImages = state.blackmailTypes &&
                state.blackmailTypes.includes('private-images');

            var bHTML =
                '<div class="next-step-item">' +
                    '<div class="next-step-number">1</div>' +
                    '<div class="next-step-content">' +
                        '<span class="next-step-priority">Step 1</span>' +
                        '<h4 class="next-step-title">Do not pay or give in to demands</h4>' +
                        '<p class="next-step-description">Paying or agreeing rarely stops the blackmail. It often leads to more demands.</p>' +
                    '</div>' +
                '</div>' +
                '<button class="download-summary-btn" onclick="downloadSummary()">Download my summary</button>' +
                '<div class="next-step-item">' +
                    '<div class="next-step-number">2</div>' +
                    '<div class="next-step-content">' +
                        '<span class="next-step-priority">Step 2</span>' +
                        '<h4 class="next-step-title">Report the blackmail</h4>' +
                        '<p class="next-step-description">Blackmail is a criminal offence under Section 21 of the Theft Act 1968. You can report it even if you are not sure whether you want to take action yet.</p>' +
                        '<div class="helpline-pair">' +
                            '<div class="helpline-card">' +
                                '<div class="helpline-name">Police non-emergency</div>' +
                                '<div class="helpline-number">101</div>' +
                                '<div class="helpline-tag">Get a crime reference number</div>' +
                            '</div>' +
                            '<div class="helpline-card">' +
                                '<div class="helpline-name">Action Fraud</div>' +
                                '<div class="helpline-number">0300 123 2040</div>' +
                                '<a class="helpline-link" href="https://www.reportfraud.police.uk" target="_blank" rel="noopener noreferrer">reportfraud.police.uk</a>' +
                                '<div class="helpline-tag">Online &amp; financial blackmail</div>' +
                            '</div>' +
                        '</div>' +
                    '</div>' +
                '</div>' +
                '<div class="next-step-item">' +
                    '<div class="next-step-number">3</div>' +
                    '<div class="next-step-content">' +
                        '<span class="next-step-priority">Step 3</span>' +
                        '<h4 class="next-step-title">Keep evidence safe</h4>' +
                        '<p class="next-step-description">Do not delete messages, screenshots or profiles. Save everything somewhere the person cannot access.</p>' +
                        '<div class="evidence-strip">' +
                            '<ul class="evidence-strip-list">' +
                                '<li>Screenshot all threatening messages before blocking</li>' +
                                '<li>Save usernames, profile links and phone numbers</li>' +
                                '<li>Note dates and times of every threat</li>' +
                                '<li>Forward evidence to a private email account</li>' +
                                '<li>Do not edit or alter screenshots</li>' +
                            '</ul>' +
                        '</div>' +
                    '</div>' +
                '</div>' +
                '<div class="next-step-item">' +
                    '<div class="next-step-number">4</div>' +
                    '<div class="next-step-content">' +
                        '<span class="next-step-priority">Step 4</span>' +
                        '<h4 class="next-step-title">Get support now</h4>' +
                        '<div class="helpline-grid">' +
                            '<div class="helpline-card">' +
                                '<div class="helpline-name">Victim Support</div>' +
                                '<div class="helpline-number">08 08 16 89 111</div>' +
                                '<div class="helpline-tag">Free &middot; 24 hours</div>' +
                            '</div>' +
                            '<div class="helpline-card">' +
                                '<div class="helpline-name">National Domestic Abuse Helpline</div>' +
                                '<div class="helpline-number">0808 2000 247</div>' +
                                '<div class="helpline-tag">Free &middot; 24 hours</div>' +
                            '</div>';

            if (hasPrivateImages) {
                bHTML +=
                            '<div class="helpline-card">' +
                                '<div class="helpline-name">Revenge Porn Helpline</div>' +
                                '<div class="helpline-number">0345 6000 459</div>' +
                                '<div class="helpline-tag">Adults 18+ &middot; Free &middot; Image removal help</div>' +
                            '</div>';
            }

            bHTML +=
                        '</div>' +
                    '</div>' +
                '</div>' +
                '<div class="reassurance-banner">' +
                    'What is happening to you is a crime. You are not the one in the wrong.' +
                '</div>' +
                '<div class="student-action-buttons">' +
                    '<button class="next-step-download" onclick="showSupportPage()">Find support near me</button>' +
                '</div>';

            nextStepsList.innerHTML = bHTML;
        }

        if (panelHeading) {
            panelHeading.textContent = 'Your Summary Is Ready';
        }

        return;
    }

    if (heading) {
        heading.textContent = 'Your Support Summary';
    }

    if (nextStepsList) {
        var existingSupportCta = document.getElementById('results-support-cta');
        if (existingSupportCta) {
            existingSupportCta.remove();
        }

        nextStepsList.innerHTML =
            '<div class="next-step-item">' +
                '<div class="next-step-number">1</div>' +
                '<div class="next-step-content">' +
                    '<span class="next-step-priority">Step 1</span>' +
                    '<h4 class="next-step-title">Talk to someone you trust</h4>' +
                    '<p class="next-step-description">A teacher, school counsellor, safeguarding lead, family member or friend. You do not have to explain everything.</p>' +
                '</div>' +
            '</div>' +
            '<button class="download-summary-btn" onclick="downloadSummary()">Download my summary</button>' +
            '<div class="next-step-item">' +
                '<div class="next-step-number">2</div>' +
                '<div class="next-step-content">' +
                    '<span class="next-step-priority">Step 2</span>' +
                    '<h4 class="next-step-title">Contact Childline</h4>' +
                    '<p class="next-step-description">Free, confidential support for anyone under 19. You can call or chat online &mdash; you do not have to give your name.</p>' +
                    '<div class="helpline-pair">' +
                        '<div class="helpline-card">' +
                            '<div class="helpline-name">Childline</div>' +
                            '<div class="helpline-number">0800 1111</div>' +
                            '<div class="helpline-tag">Under 19s &middot; Free &middot; 24 hours</div>' +
                        '</div>' +
                        '<div class="helpline-card">' +
                            '<div class="helpline-name">Childline online chat</div>' +
                            '<a class="helpline-link" href="https://www.childline.org.uk" target="_blank" rel="noopener noreferrer">childline.org.uk</a>' +
                            '<div class="helpline-tag">Log in or create an account</div>' +
                        '</div>' +
                    '</div>' +
                '</div>' +
            '</div>' +
            '<div class="next-step-item">' +
                '<div class="next-step-number">3</div>' +
                '<div class="next-step-content">' +
                    '<span class="next-step-priority">Step 3</span>' +
                    '<h4 class="next-step-title">Know that what is happening may be a crime</h4>' +
                    '<p class="next-step-description">Threats, blackmail, and sharing private images without consent are criminal offences. You are not in trouble. You do not have to deal with this on your own.</p>' +
                '</div>' +
            '</div>' +
            '<div class="next-step-item">' +
                '<div class="next-step-number">4</div>' +
                '<div class="next-step-content">' +
                    '<span class="next-step-priority">Step 4</span>' +
                    '<h4 class="next-step-title">Get help with online threats</h4>' +
                    '<p class="next-step-description">Specialist services can help you remove images and report online abuse safely.</p>' +
                    '<div class="helpline-pair">' +
                        '<div class="helpline-card">' +
                            '<div class="helpline-name">The Cyber Helpline</div>' +
                            '<a class="helpline-link" href="https://www.thecyberhelpline.com" target="_blank" rel="noopener noreferrer">thecyberhelpline.com</a>' +
                            '<div class="helpline-tag">Free &middot; Online support</div>' +
                        '</div>' +
                        '<div class="helpline-card">' +
                            '<div class="helpline-name">CEOP</div>' +
                            '<a class="helpline-link" href="https://www.ceop.police.uk" target="_blank" rel="noopener noreferrer">ceop.police.uk</a>' +
                            '<div class="helpline-tag">Under 18s &middot; Report online abuse</div>' +
                        '</div>' +
                    '</div>' +
                '</div>' +
            '</div>' +
            '<div class="evidence-strip">' +
                '<div class="evidence-strip-title">If it is safe to do so, keep any evidence</div>' +
                '<ul class="evidence-strip-list">' +
                    '<li>Screenshots of threatening messages, posts or images</li>' +
                    '<li>Records of dates and what was said or sent</li>' +
                    '<li>Any usernames, accounts or profiles involved</li>' +
                    '<li>Emails, call logs or voicemails</li>' +
                    '<li>Do not delete anything until you have spoken to someone who can help</li>' +
                '</ul>' +
            '</div>' +
            '<div class="student-more-support">' +
                '<h3 class="student-more-support-heading">More support</h3>' +
                '<div class="helpline-grid">' +
                    '<div class="helpline-card">' +
                        '<div class="helpline-name">The Mix</div>' +
                        '<div class="helpline-number">0808 808 4994</div>' +
                        '<div class="helpline-tag">Under 25s &middot; Free</div>' +
                    '</div>' +
                    '<div class="helpline-card">' +
                        '<div class="helpline-name">Victim Support</div>' +
                        '<div class="helpline-number">08 08 16 89 111</div>' +
                        '<div class="helpline-tag">Free &middot; 24 hours</div>' +
                    '</div>' +
                    '<div class="helpline-card">' +
                        '<div class="helpline-name">Samaritans</div>' +
                        '<div class="helpline-number">116 123</div>' +
                        '<div class="helpline-tag">Free &middot; 24 hours</div>' +
                    '</div>' +
                    '<div class="helpline-card">' +
                        '<div class="helpline-name">Muslim Youth Helpline</div>' +
                        '<div class="helpline-number">0808 808 2008</div>' +
                        '<div class="helpline-tag">Free &middot; Confidential</div>' +
                    '</div>' +
                '</div>' +
            '</div>' +
            '<div class="reassurance-banner">' +
                'You do not have to deal with this alone' +
            '</div>' +
            '<div class="student-action-buttons">' +
                '<button class="next-step-download" onclick="showSupportPage()">Find support near me</button>' +
            '</div>';
    }

    if (panelHeading) {
        panelHeading.textContent = 'Your Summary Is Ready';
    }
}


/* ----------------------------------------------------------------
   10. KEY GUIDANCE BUILDER
   Assembles a personalised list of guidance points based on what
   the user has told us. Each condition below adds a relevant point.
   ---------------------------------------------------------------- */

function buildKeyGuidance() {
    var cards = [];

    /* No support organisation letter — recommend seeking one */
    if (!state.evidence || !state.evidence.includes('dv-support-letter')) {
        cards.push({
            title: 'Support organisation letter',
            text:
                'Where possible, obtaining a letter or referral from a domestic abuse support ' +
                'organisation — such as through a local IDVA service or MARAC referral — ' +
                'can significantly strengthen your application. Organisations such as ' +
                "Women's Aid Luton or Luton All Women's Centre may be able to assist."
        });
    }

    /* Worried abuser will find out — confidentiality note */
    if (state.pathway === 'dv' && state.worriedAbuserFindsOut === 'yes') {
        cards.push({
            title: 'Keeping your application confidential',
            text:
                'You have indicated concern that the abuser may find out about this application. ' +
                'Please discuss confidentiality arrangements with your solicitor. ' +
                'It is possible to request that all Home Office correspondence is sent to ' +
                'a safe alternative address.'
        });
    }

    /* No or uncertain UKVI access */
    if (state.pathway !== 'student' && (state.ukviAccess === 'no' || state.ukviAccess === 'not-sure')) {
        cards.push({
            title: 'UKVI online account',
            text:
                'If you do not have access to your own UKVI online account, a solicitor ' +
                'can help you set one up or manage the application on your behalf.'
        });
    }

    /* Previous Home Office contact */
    if (state.pathway === 'dv' && state.homeOfficeContact === 'yes') {
        cards.push({
            title: 'Previous Home Office contact',
            text:
                'You have had previous contact with the Home Office about this situation. ' +
                'It is important that a solicitor reviews the full history of your case ' +
                'before any new application is submitted.'
        });
    }

    /* Children with disability — additional needs note */
    if (state.childrenDisability === 'yes') {
        cards.push({
            title: 'Dependent child with additional needs',
            text:
                'You have indicated that a dependent child has a disability or additional needs. ' +
                'This should be included in your application. A solicitor can advise on how ' +
                'best to present this information.'
        });
    }

    /* Build the intro paragraph */
    var introHTML =
        '<div class="guidance-intro">' +
            '<p>Evidence is considered <em>in the round</em>. Even if you have limited ' +
            'documentation, your personal statement and other supporting information ' +
            'are important and will be taken into account.</p>' +
            '<p>The impact of trauma is recognised in domestic abuse immigration applications. ' +
            'You are not expected to recall every detail perfectly. A solicitor can help ' +
            'you present your account clearly and sensitively.</p>' +
        '</div>';

    /* Build the personalised cards */
    var cardsHTML = '';
    if (cards.length > 0) {
        var cardItems = cards.map(function(c) {
            return (
                '<div class="guidance-card">' +
                    '<div class="guidance-card-title">' + c.title + '</div>' +
                    '<div class="guidance-card-text">' + c.text + '</div>' +
                '</div>'
            );
        }).join('');
        cardsHTML = '<div class="guidance-cards">' + cardItems + '</div>';
    }

    /* Timeline warning — shown separately below the cards */
    var timelineWarning = buildTimelineWarning();

    return (
        '<div class="summary-guidance">' +
            '<h3>Key Guidance</h3>' +
            introHTML +
            cardsHTML +
            timelineWarning +
        '</div>'
    );
}

// Builds the orange timeline warning box based on visa expiry date.
// Returns an empty string if no warning is needed.
function buildTimelineWarning() {
    if (state.pathway !== 'dv') return '';

    var year  = state.visaExpiryYear;
    var month = state.visaExpiryMonth;

    // Unknown expiry — prompt user to find out urgently
    if (year === 'dont-know' || (!month && !year)) {
        return (
            '<div class="summary-warning">' +
            '<strong>Timeline note:</strong> Your visa expiry date is unknown. ' +
            'It is important to establish whether your current leave is still valid as soon as possible. ' +
            'An overstayed visa does not necessarily prevent an application, but it may affect the process. ' +
            'Please seek legal advice promptly.' +
            '</div>'
        );
    }

    // Expiry within 3 months — urgent warning
    if (visaExpiringSoon()) {
        return (
            '<div class="summary-warning">' +
            '<strong>Urgent timeline warning:</strong> Your visa or leave to remain is expiring very soon. ' +
            'You should seek legal advice as soon as possible. ' +
            'Applying before your leave expires is strongly recommended wherever it is safe to do so.' +
            '</div>'
        );
    }

    return ''; // No warning needed
}


/* ----------------------------------------------------------------
   11. PANEL STATUS BUILDER
   Evaluates the user's answers and returns one of three DV-safe
   status levels: 'urgent', 'important', or 'prepared'.
   Urgent always overrides important. Prepared is the safe default.
   No risk labels. No pass/fail wording.
   ---------------------------------------------------------------- */

function buildPanelStatus() {

    /* --- Urgent triggers --- */
    var hasUrgentConcern = (
        state.stillLivingWithAbuser === 'yes' ||
        (state.pathway === 'dv' && state.worriedAbuserFindsOut === 'yes') ||
        state.urgentHelp           === 'yes' ||
        (state.pathway === 'dv' && visaExpiringSoon())
    );

    /* Previous HO contact combined with any other urgent concern */
    var hoContactWithUrgent = (
        state.pathway === 'dv' &&
        state.homeOfficeContact === 'yes' && (
            state.stillLivingWithAbuser === 'yes' ||
            (state.pathway === 'dv' && state.worriedAbuserFindsOut === 'yes') ||
            state.urgentHelp           === 'yes' ||
            visaExpiringSoon()
        )
    );

    if (hasUrgentConcern || hoContactWithUrgent) {
        return {
            level:   'urgent',
            heading: 'Support may be needed soon',
            text:    'You indicated some concerns about safety, housing, or finances. These are common, and support is available. Please speak to a solicitor or support worker when it is safe and possible for you.',
            icon:    '!'
        };
    }

    /* --- Important triggers (only reached if urgent is not triggered) --- */
    var noEvidence = (
        !state.evidence ||
        state.evidence.length === 0 ||
        state.evidence.includes('no-evidence')
    );

    var visaUnknown = state.pathway === 'dv' && (
        state.visaExpiryYear === 'dont-know' ||
        (!state.visaExpiryYear && !state.visaExpiryMonth)
    );

    var hasImportantConcern = (
        noEvidence ||
        (state.pathway === 'dv' && state.homeOfficeContact === 'yes') ||
        state.ukviAccess        === 'no'  ||
        state.ukviAccess        === 'not-sure' ||
        state.hasChildren       === 'yes' ||
        visaUnknown
    );

    if (hasImportantConcern) {
        return {
            level:   'important',
            heading: 'Important points to discuss',
            text:    'Your summary shows some topics a solicitor can explain to you. Nothing in your answers stops you from seeking advice.',
            icon:    '!'
        };
    }

    /* --- Default: prepared --- */
    return {
        level:   'prepared',
        heading: 'Your summary is ready',
        text:    'Your summary is ready to share with a solicitor or support worker. They can review your situation and advise on next steps. There is no rush. You can come back to this page anytime.',
        icon:    ''
    };
}


/* ----------------------------------------------------------------
   12. EDIT SUMMARY
   Takes the user back to Step 1. All form fields retain their
   previously selected values so the user can change specific answers.
   ---------------------------------------------------------------- */

function editSummary() {
    showStep(1);
}


/* ----------------------------------------------------------------
   12. DOWNLOAD SUMMARY
   Builds a plain text version of the summary and downloads it as
   dv-summary.txt using a Blob URL. No server is involved.
   The file is created entirely in the browser and is never uploaded.
   ---------------------------------------------------------------- */

function downloadSummary() {
    var today   = new Date();
    var dateStr = today.getDate() + ' ' + monthNames[today.getMonth() + 1] + ' ' + today.getFullYear();

    /* ---- Student pathway: separate download, early return ---- */
    if (state.pathway === 'student') {
        var sLines = [];

        sLines.push('CLARESPATH - SUPPORT SUMMARY');
        sLines.push('========================================');
        sLines.push('Generated: ' + dateStr);
        sLines.push('');
        sLines.push('This summary is for your personal records.');
        sLines.push('It is not legal advice. No data has been stored.');
        sLines.push('');

        sLines.push('--- WHAT YOU TOLD US ---');
        if (state.abuseTypes && state.abuseTypes.length > 0) {
            sLines.push('Types of abuse experienced:');
            state.abuseTypes.forEach(function(t) {
                sLines.push('  - ' + (abuseTypeLabels[t] || t));
            });
        } else {
            sLines.push('Types of abuse experienced: Not provided');
        }
        sLines.push('Still living with the abuser: ' + yesNo(state.stillLivingWithAbuser));
        sLines.push('Urgent help needed: '           + yesNo(state.urgentHelp));
        sLines.push('');

        sLines.push('--- WHAT YOU CAN DO ---');
        sLines.push('1. Talk to someone you trust — a teacher, school counsellor, safeguarding lead or family member');
        sLines.push('2. Contact Childline on 0800 1111 — free, confidential, 24 hours');
        sLines.push('3. If someone is threatening or blackmailing you, this may be a crime');
        sLines.push('4. Keep evidence — screenshots of messages, usernames, dates and times');
        sLines.push('5. Get help with online threats — thecyberhelpline.com or ceop.police.uk');
        sLines.push('');

        sLines.push('--- HELPLINES ---');
        sLines.push('Childline: 0800 1111 (under 19s, free, 24/7)');
        sLines.push('The Mix: 0808 808 4994 (under 25s, free)');
        sLines.push('Victim Support: 08 08 16 89 111 (free, 24/7)');
        sLines.push('Samaritans: 116 123 (free, 24 hours)');
        sLines.push('Muslim Youth Helpline: 0808 808 2008 (free, confidential)');
        sLines.push('Cyber Helpline: thecyberhelpline.com');
        sLines.push('CEOP: ceop.police.uk (under 18s)');
        sLines.push('');

        sLines.push('--- REMEMBER ---');
        sLines.push('What is happening to you is not your fault.');
        sLines.push('You do not have to deal with this alone.');
        sLines.push('Help is available, free and confidential.');
        sLines.push('');
        sLines.push('--- END OF SUMMARY ---');

        var sText = sLines.join('\n');
        var sBlob = new Blob([sText], { type: 'text/plain' });
        var sUrl  = URL.createObjectURL(sBlob);
        var sLink = document.createElement('a');
        sLink.href     = sUrl;
        sLink.download = 'support-summary.txt';
        document.body.appendChild(sLink);
        sLink.click();
        document.body.removeChild(sLink);
        URL.revokeObjectURL(sUrl);
        return;
    }

    /* ---- Blackmail pathway: separate download, early return ---- */
    if (state.pathway === 'blackmail') {
        var blackmailTypeLabels = {
            'private-images':    'Threats to share private photos or videos',
            'status-threats':    'Threats to use my immigration status against me',
            'exposure':          'Threats to expose personal information',
            'prefer-not-to-say': 'Prefer not to say'
        };

        var bLines = [];

        bLines.push('CLARESPATH - BLACKMAIL & THREATS SUMMARY');
        bLines.push('========================================');
        bLines.push('Generated: ' + dateStr);
        bLines.push('');
        bLines.push('This summary is for your personal records.');
        bLines.push('It is not legal advice. No data has been stored.');
        bLines.push('');

        bLines.push('--- WHAT YOU TOLD US ---');
        if (state.blackmailTypes && state.blackmailTypes.length > 0) {
            bLines.push('Types of threat experienced:');
            state.blackmailTypes.forEach(function(t) {
                bLines.push('  - ' + (blackmailTypeLabels[t] || t));
            });
        } else {
            bLines.push('Types of threat experienced: Not provided');
        }
        if (state.abuseTypes && state.abuseTypes.length > 0) {
            bLines.push('Types of abuse experienced:');
            state.abuseTypes.forEach(function(t) {
                bLines.push('  - ' + (abuseTypeLabels[t] || t));
            });
        } else {
            bLines.push('Types of abuse experienced: Not provided');
        }
        bLines.push('Still living with the abuser: ' + yesNo(state.stillLivingWithAbuser));
        bLines.push('Urgent help needed: '           + yesNo(state.urgentHelp));
        bLines.push('');

        bLines.push('--- WHAT TO DO ---');
        bLines.push('1. Do not pay or give in to demands — it rarely stops and often escalates');
        bLines.push('2. Do not delete evidence — keep all messages, screenshots and profiles');
        bLines.push('3. Do not engage further — stop responding if safe to do so');
        bLines.push('4. Report to police on 101 or Action Fraud on 0300 123 2040');
        bLines.push('5. Speak to Victim Support on 08 08 16 89 111');
        bLines.push('');

        bLines.push('--- REPORTING ---');
        bLines.push('Police non-emergency: 101');
        bLines.push('Action Fraud (online/financial): 0300 123 2040');
        bLines.push('CEOP (online sexual blackmail): ceop.police.uk');
        bLines.push('Revenge Porn Helpline: 0345 6000 459 (if images involved)');
        bLines.push('');

        bLines.push('--- HELPLINES ---');
        bLines.push('National Domestic Abuse Helpline: 0808 2000 247 (free, 24/7)');
        bLines.push('Victim Support: 08 08 16 89 111 (free, 24/7)');
        bLines.push('Samaritans: 116 123 (free, 24 hours)');
        bLines.push('National Stalking Helpline: 0808 802 0300');
        bLines.push('Cyber Helpline: thecyberhelpline.com');
        bLines.push('Muslim Community Helpline: 020 8904 8193');
        bLines.push('');

        bLines.push('--- IMPORTANT ---');
        bLines.push('Blackmail is a criminal offence under Section 21 of the Theft Act 1968.');
        bLines.push('Threatening to share intimate images is an offence under the Online Safety Act 2023.');
        bLines.push('What is happening to you is a crime. You are not the one in the wrong.');
        bLines.push('');
        bLines.push('--- END OF SUMMARY ---');

        var bText = bLines.join('\n');
        var bBlob = new Blob([bText], { type: 'text/plain' });
        var bUrl  = URL.createObjectURL(bBlob);
        var bLink = document.createElement('a');
        bLink.href     = bUrl;
        bLink.download = 'blackmail-summary.txt';
        document.body.appendChild(bLink);
        bLink.click();
        document.body.removeChild(bLink);
        URL.revokeObjectURL(bUrl);
        return;
    }

    // Build the plain text content line by line
    var lines = [];

    lines.push(state.pathway === 'student' ? 'CLARESPATH - SUPPORT SUMMARY' : 'DV VISA PATHWAY HELPER - CASE SUMMARY');
    lines.push('========================================');
    lines.push('Generated: ' + dateStr);
    lines.push('');
    lines.push('IMPORTANT DISCLAIMER:');
    lines.push('This summary is not legal advice and does not confirm eligibility');
    lines.push('for any visa route or immigration application. Please speak to a');
    lines.push('qualified immigration solicitor for a full assessment of your case.');
    lines.push('');

    lines.push('--- RELATIONSHIP & ELIGIBILITY ---');
    if (state.pathway !== 'student') {
        lines.push('Most recent visa / permission: ' + (visaTypeLabels[state.visaType] || state.visaType || 'Not provided'));
    }
    lines.push('Applying from: '                 + (locationLabels[state.location] || state.location || 'Not provided'));
    lines.push('Relationship permanently broken down: ' + yesNo(state.relationshipBreakdown));
    lines.push('Breakdown caused by domestic abuse: '   + yesNo(state.abuseCausedBreakdown));
    lines.push('');

    lines.push('--- TYPES OF ABUSE ---');
    if (state.abuseTypes && state.abuseTypes.length > 0) {
        state.abuseTypes.forEach(function(t) {
            lines.push('  - ' + (abuseTypeLabels[t] || t));
        });
    } else {
        lines.push('  Not provided');
    }
    lines.push('');

    lines.push('--- EVIDENCE COLLECTED ---');
    if (state.evidence && state.evidence.length > 0) {
        state.evidence.forEach(function(e) {
            lines.push('  - ' + (evidenceLabels[e] || e));
        });
    } else {
        lines.push('  Not provided');
    }
    lines.push('');

    if (state.hasChildren === 'yes') {
        lines.push('--- CHILDREN ---');
        lines.push('Number of dependent children: '               + (state.childrenCount || 'Not specified'));
        lines.push('Any child under 18: '                         + yesNo(state.childrenUnder18));
        lines.push('Any child with disability / additional needs: '+ yesNo(state.childrenDisability));
        lines.push('');
    }

    lines.push('--- CURRENT SITUATION ---');
    lines.push('Still living with the abuser: '         + yesNo(state.stillLivingWithAbuser));
    if (state.pathway === 'dv') {
        lines.push('Worried abuser will find out: '     + yesNo(state.worriedAbuserFindsOut));
    }
    lines.push('Urgent help needed (housing / money): ' + yesNo(state.urgentHelp));
    if (state.pathway !== 'student') {
        lines.push('Access to own UKVI account: '       + yesNo(state.ukviAccess));
    }
    if (state.pathway === 'dv') {
        lines.push('Previous Home Office contact: '     + yesNo(state.homeOfficeContact));
        lines.push('Visa / leave expiry: '              + formatVisaExpiry());
    }
    lines.push('');

    lines.push('--- SUGGESTED NEXT STEPS ---');
    if (state.pathway === 'student') {
        lines.push('- You do not have to deal with this alone');
        lines.push('- Speak to a trusted adult, school counsellor or safeguarding lead');
        lines.push('- Contact Childline on 0800 1111 - free, confidential, 24 hours');
        lines.push('- If someone is threatening or blackmailing you this may be a crime');
        lines.push('- Keep any evidence such as screenshots of messages or threats');
    } else {
        lines.push('- Save or download your summary using the button below.');
        lines.push('- Consider preparing a short personal statement in your own words.');
        lines.push('- Keep any evidence you have in a safe place where the abuser cannot access it.');
        if (state.pathway === 'dv') {
            lines.push('- Speak to a solicitor as a priority if your visa is expiring soon, you have');
            lines.push('  received a refusal, or you are unsure about your UKVI account.');
        }
        lines.push('- Contact local support if you need help with housing, money, safety, or your children.');
    }
    lines.push('');
    lines.push('--- LEGAL DISCLAIMER ---');
    lines.push('This tool does not provide legal advice, does not confirm eligibility, and does');
    lines.push('not guarantee any Home Office decision. Domestic abuse immigration cases are');
    lines.push('evidence-sensitive and should be reviewed by a qualified adviser or solicitor');
    lines.push('where possible.');
    lines.push('');
    lines.push('This summary may be shared with a qualified immigration solicitor, accredited adviser, support worker, or domestic abuse organisation.');
    lines.push('');
    lines.push('--------------------------------------------');
    lines.push('QUESTIONS TO ASK YOUR SOLICITOR OR ADVISER');
    lines.push('You do not need to ask all of these.');
    lines.push('');
    lines.push('- What immigration route may apply to my situation?');
    lines.push('- Should I ask about MVDAC?');
    lines.push('- Should I ask about Appendix Victim of Domestic Abuse?');
    lines.push('- What evidence is safe and useful in my case?');
    if (state.pathway !== 'student') {
        lines.push('- What should I do if my partner controls my UKVI account?');
    }
    lines.push('- What should I do if I am outside the UK or was abandoned overseas?');
    lines.push('- Can I get legal aid or a fee waiver?');
    lines.push('- Do I need to pass the Life in the UK test or English language test for this route?');
    lines.push('- Am I exempt from financial requirements under Appendix Victim of Domestic Abuse?');
    lines.push('- What happens to my immigration status while I wait for a decision?');
    lines.push('');

    var evidenceToggle = document.getElementById(
        'evidence-checklist-toggle');
    if (evidenceToggle && evidenceToggle.checked) {
        lines.push(
            '\n\n--------------------------------------------'
        );
        lines.push('POSSIBLE EVIDENCE TO DISCUSS WITH YOUR SOLICITOR');
        lines.push('You do not need every item on this list.');
        lines.push('A solicitor or qualified adviser can help decide what is relevant and safe to use.');
        lines.push('Do not collect, store or share evidence if doing so may put you at risk.');
        lines.push('');
        lines.push('- Personal statement explaining your relationship, abuse and why the relationship broke down');
        lines.push('- Police report, crime reference number or incident log, if available');
        lines.push('- Court order, injunction, non-molestation order, occupation order, DVPO or DAPO, if any');
        lines.push('- Medical, GP, hospital, counselling or mental health letter, if available');
        lines.push('- Letter from a refuge, IDVA, ISVA, domestic abuse charity or support worker, if available');
        lines.push('- MARAC referral, DASH risk assessment or safeguarding referral, if available');
        lines.push('- Social services, school or health visitor records, especially if children are affected');
        lines.push('- Messages, call logs, emails, screenshots or social media evidence, only if safe to keep');
        lines.push('- Evidence of threats, harassment, stalking, tracking or technology abuse');
        lines.push('- Evidence that your passport, BRP, eVisa, phone or documents were controlled');
        if (state.pathway !== 'student') {
            lines.push('- Evidence that your UKVI account, email address or phone number was controlled');
        }
        lines.push('- Evidence of financial abuse, no access to money, forced debt or blocked benefits');
        lines.push('- Evidence of isolation, being stopped from working, studying or contacting family');
        if (state.pathway !== 'student') {
            lines.push('- Evidence that your partner threatened to cancel your visa or report you to the Home Office');
            lines.push('- Evidence that your visa was allowed to expire because of the abuse');
        }
        lines.push('- Evidence of homelessness, refuge accommodation or housing support');
        lines.push('- Evidence of abandonment outside the UK or being prevented from returning');
        if (state.pathway !== 'student') {
            lines.push('- Any previous Home Office letters, refusals or curtailment notices');
        }
    }

    lines.push('--- END OF SUMMARY ---');

    // Join all lines into one string
    var text = lines.join('\n');

    // Create a downloadable file from the text using a Blob
    var blob = new Blob([text], { type: 'text/plain' });
    var url  = URL.createObjectURL(blob);

    // Create an invisible <a> link, click it programmatically, then remove it
    var link      = document.createElement('a');
    link.href     = url;
    link.download = 'dv-summary.txt';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);

    // Release the temporary object URL from browser memory
    URL.revokeObjectURL(url);
}


/* ----------------------------------------------------------------
   13. TOGGLE INFO BOXES ON THE RESULTS PAGE
   Clicking the button shows or hides the relevant info box.
   If the box is being shown, the page scrolls to it automatically.
   ---------------------------------------------------------------- */

// Personal statement guidance toggle
function togglePersonalStatementGuidance() {
    var box = document.getElementById('personal-statement-guidance');
    box.classList.toggle('hidden');
    if (!box.classList.contains('hidden')) {
        box.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
}

// Solicitor contact toggle
function toggleSolicitorContact() {
    var box = document.getElementById('solicitor-contact');
    box.classList.toggle('hidden');
    if (!box.classList.contains('hidden')) {
        box.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
}


/* ----------------------------------------------------------------
   14. SUPPORT PAGE NAVIGATION
   showSupportPage() is called by the "Find Local Support" button.
   To return from the support page, the Back button calls showStep(6).
   ---------------------------------------------------------------- */

function showSupportPage() {
    if (state.pathway === 'student') {
        showStep('support-student');
    } else if (state.pathway === 'blackmail') {
        showStep('support-blackmail');
    } else {
        showStep('support');
    }
}


/* ----------------------------------------------------------------
   15. INITIALISE ON PAGE LOAD
   Runs once when the browser has finished loading the HTML.
   Makes sure Step 1 is active and visible when the tool first opens.
   ---------------------------------------------------------------- */

document.addEventListener('DOMContentLoaded', function() {
    showStep('landing');
});
