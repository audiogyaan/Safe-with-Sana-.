/* ========================================
   RAKSHA WOMEN SAFETY MVP
   OFFLINE JAVASCRIPT SYSTEM
======================================== */


/* ========================================
   GLOBAL DATA
======================================== */

let contacts = [
  {
    id: 1,
    name: "Mother",
    relation: "Primary Contact",
    priority: "Primary"
  },
  {
    id: 2,
    name: "Brother",
    relation: "Emergency Contact",
    priority: "Secondary"
  },
  {
    id: 3,
    name: "Best Friend",
    relation: "Trusted Friend",
    priority: "Backup"
  }
];

let reports = [];

let journeyInterval = null;
let journeyRemaining = 0;
let journeyTotal = 0;
let activeJourney = false;

let activeSOS = false;


/* ========================================
   DOM ELEMENTS
======================================== */

const pageTitle = document.getElementById("pageTitle");
const navLinks = document.querySelectorAll(".nav-link");
const sections = document.querySelectorAll(".page-section");

const toast = document.getElementById("toast");


/* ========================================
   PAGE NAVIGATION
======================================== */

function showSection(sectionId) {

  sections.forEach(section => {
    section.classList.remove("active-section");
  });

  navLinks.forEach(link => {
    link.classList.remove("active");
  });

  const targetSection = document.getElementById(sectionId);
  const targetNav = document.querySelector(
    `.nav-link[data-section="${sectionId}"]`
  );

  if (targetSection) {
    targetSection.classList.add("active-section");
  }

  if (targetNav) {
    targetNav.classList.add("active");
    pageTitle.textContent = targetNav.textContent.trim();
  }

  window.scrollTo({
    top: 0,
    behavior: "smooth"
  });
}


navLinks.forEach(link => {

  link.addEventListener("click", () => {
    showSection(link.dataset.section);
  });

});


document.querySelectorAll(".goto-btn").forEach(button => {

  button.addEventListener("click", () => {
    showSection(button.dataset.target);
  });

});


/* ========================================
   TOAST
======================================== */

function showToast(message) {

  toast.textContent = message;
  toast.classList.add("show");

  setTimeout(() => {
    toast.classList.remove("show");
  }, 3000);

}


/* ========================================
   ACTIVITY LOG
======================================== */

function addActivity(title, description) {

  const activityList = document.getElementById("activityList");

  const item = document.createElement("div");

  item.className = "activity-item";

  item.innerHTML = `
    <span class="activity-icon safe">✓</span>

    <div>
      <strong>${title}</strong>
      <p>${description}</p>
    </div>

    <small>Now</small>
  `;

  activityList.prepend(item);

  addAdminTimeline(title);

}


function addAdminTimeline(text) {

  const timeline = document.getElementById("adminTimeline");

  const item = document.createElement("div");

  item.className = "timeline-item";

  item.innerHTML = `
    <span></span>
    ${text}
  `;

  timeline.prepend(item);

}


/* ========================================
   SOS SYSTEM
======================================== */

const sosButton = document.getElementById("sosButton");
const sosModal = document.getElementById("sosModal");
const resolveSOS = document.getElementById("resolveSOS");
const sosMessage = document.getElementById("sosMessage");

let sosTimer = null;
let sosActivated = false;


function activateSOS() {

  if (activeSOS) return;

  activeSOS = true;
  sosActivated = true;

  sosModal.classList.add("show");

  sosMessage.textContent =
    "🚨 Emergency mode active";

  document.getElementById("emergencyStatus").textContent =
    "ACTIVE";

  document.getElementById("adminSOS").textContent =
    "1";

  document.getElementById("notificationCount").textContent =
    "1";

  addActivity(
    "SOS Emergency Activated",
    "Emergency incident created and demo alert flow started."
  );

  showToast("🚨 Emergency SOS Activated");

}


sosButton.addEventListener("mousedown", () => {

  sosTimer = setTimeout(() => {
    activateSOS();
  }, 2000);

});


sosButton.addEventListener("mouseup", () => {

  clearTimeout(sosTimer);

});


sosButton.addEventListener("mouseleave", () => {

  clearTimeout(sosTimer);

});


sosButton.addEventListener("touchstart", () => {

  sosTimer = setTimeout(() => {
    activateSOS();
  }, 2000);

});


sosButton.addEventListener("touchend", () => {

  clearTimeout(sosTimer);

});


resolveSOS.addEventListener("click", () => {

  activeSOS = false;

  sosModal.classList.remove("show");

  sosMessage.textContent =
    "✓ Emergency resolved. You are marked safe.";

  document.getElementById("emergencyStatus").textContent =
    "Safe";

  document.getElementById("adminSOS").textContent =
    "0";

  document.getElementById("notificationCount").textContent =
    "0";

  addActivity(
    "Emergency Resolved",
    "User confirmed that they are safe."
  );

  showToast("✓ Emergency incident resolved");

});


/* ========================================
   TRUSTED CONTACTS
======================================== */

const contactsList =
  document.getElementById("contactsList");

const contactCount =
  document.getElementById("contactCount");


function renderContacts() {

  contactsList.innerHTML = "";

  contacts.forEach(contact => {

    const contactItem =
      document.createElement("div");

    contactItem.className =
      "contact-item";

    contactItem.innerHTML = `

      <div class="contact-info">

        <div class="contact-avatar">
          ${contact.name.charAt(0).toUpperCase()}
        </div>

        <div>
          <strong>${contact.name}</strong>
          <small>
            ${contact.relation} • ${contact.priority}
          </small>
        </div>

      </div>

      <button
        class="delete-contact"
        data-id="${contact.id}"
      >
        Remove
      </button>

    `;

    contactsList.appendChild(contactItem);

  });

  contactCount.textContent =
    contacts.length;

}


document
  .getElementById("contactForm")
  .addEventListener("submit", function(event) {

    event.preventDefault();

    const name =
      document.getElementById("contactName").value;

    const relation =
      document.getElementById("contactRelation").value;

    const priority =
      document.getElementById("contactPriority").value;

    contacts.push({
      id: Date.now(),
      name,
      relation,
      priority
    });

    renderContacts();

    this.reset();

    addActivity(
      "Trusted Contact Added",
      `${name} was added to the Trusted Circle.`
    );

    showToast("Trusted contact added");

  });


contactsList.addEventListener("click", event => {

  if (
    event.target.classList.contains("delete-contact")
  ) {

    const id =
      Number(event.target.dataset.id);

    contacts =
      contacts.filter(contact =>
        contact.id !== id
      );

    renderContacts();

    showToast("Contact removed");

  }

});


/* ========================================
   SAFE JOURNEY
======================================== */

const journeyForm =
  document.getElementById("journeyForm");

const journeyTimer =
  document.getElementById("journeyTimer");

const journeyState =
  document.getElementById("journeyState");

const journeyDetails =
  document.getElementById("journeyDetails");

const safeButton =
  document.getElementById("safeButton");

const cancelJourney =
  document.getElementById("cancelJourney");

const journeyStatus =
  document.getElementById("journeyStatus");


journeyForm.addEventListener(
  "submit",
  function(event) {

    event.preventDefault();

    if (activeJourney) {
      showToast(
        "A journey is already active"
      );
      return;
    }

    const start =
      document.getElementById("journeyStart").value;

    const destination =
      document.getElementById(
        "journeyDestination"
      ).value;

    const duration =
      Number(
        document.getElementById(
          "journeyDuration"
        ).value
      );

    const contact =
      document.getElementById(
        "journeyContact"
      ).value;


    journeyRemaining =
      duration * 60;

    journeyTotal =
      journeyRemaining;

    activeJourney = true;

    journeyState.textContent =
      "Journey Active";

    journeyStatus.textContent =
      "Active";

    journeyDetails.innerHTML = `
      <strong>${start}</strong>
      →
      <strong>${destination}</strong>
      <br>
      Trusted Contact:
      ${contact}
    `;

    safeButton.disabled = false;
    cancelJourney.disabled = false;

    document.getElementById(
      "adminJourneys"
    ).textContent = "1";


    addActivity(
      "Safe Journey Started",
      `${start} → ${destination}`
    );


    updateJourneyTimer();


    journeyInterval =
      setInterval(() => {

        journeyRemaining--;

        updateJourneyTimer();

        if (journeyRemaining <= 0) {

          clearInterval(
            journeyInterval
          );

          journeyExpired();

        }

      }, 1000);


    showToast(
      "🛡️ Safe Journey Started"
    );

  }
);


function updateJourneyTimer() {

  const minutes =
    Math.floor(
      journeyRemaining / 60
    );

  const seconds =
    journeyRemaining % 60;

  journeyTimer.textContent =
    `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;


  const percentage =
    journeyTotal > 0
      ? (
          (journeyRemaining /
            journeyTotal) * 100
        )
      : 0;


  document.querySelector(
    ".timer-circle"
  ).style.background =
    `conic-gradient(
      var(--primary)
      ${percentage * 3.6}deg,
      #ddd8ff
      ${percentage * 3.6}deg
    )`;

}


function journeyExpired() {

  activeJourney = false;

  journeyState.textContent =
    "⚠️ Check-In Missed";

  journeyStatus.textContent =
    "Overdue";

  journeyDetails.innerHTML = `
    The expected check-in time has passed.
    Please confirm that you are safe.
  `;

  safeButton.disabled = false;
  cancelJourney.disabled = false;

  document.getElementById(
    "adminJourneys"
  ).textContent = "0";


  document.getElementById(
    "notificationCount"
  ).textContent = "1";


  addActivity(
    "Check-In Missed",
    "Journey reached expected arrival time without confirmation."
  );

  showToast(
    "⚠️ Safety check-in overdue"
  );

}


safeButton.addEventListener("click", () => {

  if (!activeJourney && journeyRemaining <= 0) {

    clearInterval(
      journeyInterval
    );

  }

  clearInterval(journeyInterval);

  activeJourney = false;

  journeyRemaining = 0;

  journeyTimer.textContent =
    "00:00";

  journeyState.textContent =
    "✓ Journey Completed Safely";

  journeyStatus.textContent =
    "Safe";

  journeyDetails.textContent =
    "User successfully confirmed safe arrival.";

  safeButton.disabled = true;
  cancelJourney.disabled = true;

  document.getElementById(
    "adminJourneys"
  ).textContent = "0";


  addActivity(
    "Safe Arrival Confirmed",
    "Journey successfully completed."
  );

  showToast(
    "✓ Journey completed safely"
  );

});


cancelJourney.addEventListener("click", () => {

  clearInterval(journeyInterval);

  activeJourney = false;

  journeyRemaining = 0;

  journeyTimer.textContent =
    "00:00";

  journeyState.textContent =
    "Journey Cancelled";

  journeyStatus.textContent =
    "Inactive";

  journeyDetails.textContent =
    "No active journey.";

  safeButton.disabled = true;
  cancelJourney.disabled = true;

  document.getElementById(
    "adminJourneys"
  ).textContent = "0";


  showToast(
    "Journey cancelled"
  );

});


/* ========================================
   ROUTE SYSTEM
======================================== */

document
  .getElementById("findRoutes")
  .addEventListener("click", () => {

    const from =
      document.getElementById(
        "routeFrom"
      ).value;

    const to =
      document.getElementById(
        "routeTo"
      ).value;


    document.querySelectorAll(
      ".route-card"
    ).forEach(card => {

      card.classList.remove(
        "selected"
      );

    });


    document.querySelector(
      ".recommended"
    ).classList.add(
      "selected"
    );


    addActivity(
      "SafeRoute Analysis",
      `Route analysis generated for ${from} → ${to}.`
    );

    showToast(
      "🗺️ 3 route options analyzed"
    );

  });


document
  .querySelectorAll(".why-route-btn")
  .forEach(button => {

    button.addEventListener(
      "click",
      () => {

        const explanation =
          button.nextElementSibling;

        explanation.classList.toggle(
          "show"
        );

        button.textContent =
          explanation.classList.contains("show")
            ? "Hide explanation"
            : "Why this route?";

      }
    );

  });


document
  .querySelectorAll(".route-card")
  .forEach(card => {

    card.addEventListener(
      "click",
      event => {

        if (
          event.target.classList.contains(
            "why-route-btn"
          )
        ) return;

        document
          .querySelectorAll(".route-card")
          .forEach(item => {
            item.classList.remove(
              "selected"
            );
          });

        card.classList.add(
          "selected"
        );

      }
    );

  });


/* ========================================
   SAFETY REPORTS
======================================== */

const reportForm =
  document.getElementById("reportForm");

const reportsList =
  document.getElementById("reportsList");


reportForm.addEventListener(
  "submit",
  function(event) {

    event.preventDefault();

    const category =
      document.getElementById(
        "reportCategory"
      ).value;

    const location =
      document.getElementById(
        "reportLocation"
      ).value;

    const description =
      document.getElementById(
        "reportDescription"
      ).value;

    const anonymous =
      document.getElementById(
        "anonymousReport"
      ).checked;


    const report = {
      id: Date.now(),
      category,
      location,
      description,
      anonymous,
      status: "Pending Review"
    };


    reports.unshift(report);

    renderReports();

    this.reset();


    document.getElementById(
      "adminReports"
    ).textContent =
      reports.length;


    document.getElementById(
      "adminPending"
    ).textContent =
      reports.length;


    addActivity(
      "New Safety Report",
      `${category} reported at ${location}.`
    );


    showToast(
      "Safety report submitted for review"
    );

  }
);


function renderReports() {

  reportsList.innerHTML = "";

  if (reports.length === 0) {

    reportsList.innerHTML =
      `<p class="empty-state">
        No new reports submitted in this session.
      </p>`;

    return;
  }


  reports.forEach(report => {

    const item =
      document.createElement("div");

    item.className =
      "report-item";

    item.innerHTML = `

      <div>

        <strong>
          ${report.category}
        </strong>

        <p>
          📍 ${report.location}
          <br>
          ${report.description}
        </p>

      </div>

      <div>

        <span class="tag caution">
          ${report.status}
        </span>

      </div>

    `;

    reportsList.appendChild(item);

  });

}


/* ========================================
   RAKSHAK AI
   OFFLINE INTENT MATCHING
======================================== */

const cyberKnowledge = [

  {
    keywords: [
      "fake profile",
      "fake account",
      "fake instagram",
      "fake id",
      "impersonation",
      "meri photo",
      "using my photo"
    ],

    title:
      "Fake Profile / Impersonation",

    risk:
      "HIGH CONCERN",

    response: `
      <strong>Problem detected:</strong> Fake Profile / Impersonation<br><br>

      <strong>What to do:</strong><br>
      • Preserve relevant account details and screenshots.<br>
      • Use the platform's reporting tools for impersonation.<br>
      • Secure your own account with a unique password and 2-step verification.<br>
      • Avoid engaging with suspicious accounts.<br><br>

      <strong>Prevention:</strong>
      Review public profile information and privacy settings.
    `
  },


  {
    keywords: [
      "hack",
      "hacked",
      "account stolen",
      "account access",
      "instagram hack",
      "password changed",
      "login problem"
    ],

    title:
      "Account Security Concern",

    risk:
      "HIGH CONCERN",

    response: `
      <strong>Problem detected:</strong> Possible Account Compromise<br><br>

      <strong>Recommended actions:</strong><br>
      • Use the platform's official account recovery process.<br>
      • Change your password from a trusted device if possible.<br>
      • Review logged-in devices and remove unknown sessions.<br>
      • Enable 2-step verification.<br>
      • Do not share OTPs, passwords or recovery codes.
    `
  },


  {
    keywords: [
      "otp",
      "verification code",
      "code bhejo",
      "code share"
    ],

    title:
      "OTP / Verification Scam",

    risk:
      "HIGH RISK",

    response: `
      <strong>Problem detected:</strong> OTP or verification-code scam indicators.<br><br>

      <strong>Important:</strong>
      Do not share passwords, OTPs or recovery codes with unknown people.<br><br>

      <strong>Red flags:</strong><br>
      • Urgent pressure<br>
      • Unexpected verification request<br>
      • Someone claiming they need your code to help you
    `
  },


  {
    keywords: [
      "link",
      "phishing",
      "suspicious website",
      "login page",
      "click here"
    ],

    title:
      "Suspicious Link / Phishing",

    risk:
      "CAUTION",

    response: `
      <strong>Problem detected:</strong> Possible phishing or suspicious-link concern.<br><br>

      <strong>Safe approach:</strong><br>
      • Do not enter passwords or sensitive information into an unfamiliar page.<br>
      • Verify the website independently instead of trusting the message link.<br>
      • Check for unusual spelling, urgency or unexpected requests.
    `
  },


  {
    keywords: [
      "message",
      "harass",
      "harassment",
      "abuse",
      "abusive",
      "bullying",
      "cyberbullying",
      "dm"
    ],

    title:
      "Online Harassment",

    risk:
      "MODERATE TO HIGH",

    response: `
      <strong>Problem detected:</strong> Online harassment concern.<br><br>

      <strong>Recommended next steps:</strong><br>
      • Avoid escalating the interaction.<br>
      • Preserve relevant messages and account details.<br>
      • Use block and report tools where appropriate.<br>
      • Tell a trusted person if you feel unsafe or overwhelmed.
    `
  },


  {
    keywords: [
      "stalk",
      "stalking",
      "baar baar",
      "new account",
      "block ke baad",
      "follow"
    ],

    title:
      "Cyberstalking / Persistent Contact",

    risk:
      "HIGH CONCERN",

    response: `
      <strong>Problem detected:</strong> Persistent unwanted online contact.<br><br>

      <strong>Suggested actions:</strong><br>
      • Preserve a record of repeated contact.<br>
      • Review account privacy settings.<br>
      • Block/report relevant accounts where appropriate.<br>
      • Inform a trusted person if the behavior continues or makes you feel unsafe.
    `
  },


  {
    keywords: [
      "blackmail",
      "threat",
      "leak",
      "photo leak",
      "private photo",
      "extortion"
    ],

    title:
      "Threat / Blackmail Concern",

    risk:
      "HIGH CONCERN",

    response: `
      <strong>Problem detected:</strong> Online threat or blackmail concern.<br><br>

      <strong>Focus on safety:</strong><br>
      • Preserve relevant messages, usernames and timestamps.<br>
      • Avoid sharing additional sensitive information.<br>
      • Tell a trusted adult/person.<br>
      • Use appropriate platform reporting and official support/reporting channels.
    `
  },


  {
    keywords: [
      "upi",
      "payment",
      "money",
      "refund",
      "cashback",
      "qr",
      "prize",
      "won"
    ],

    title:
      "Financial Scam Indicators",

    risk:
      "HIGH RISK",

    response: `
      <strong>Problem detected:</strong> Possible financial scam indicators.<br><br>

      <strong>Red flags:</strong><br>
      • Unexpected money/prize claims<br>
      • Pressure to act immediately<br>
      • Requests for sensitive banking information<br>
      • Unknown payment instructions<br><br>

      Do not share sensitive financial credentials with unverified contacts.
    `
  },


  {
    keywords: [
      "job",
      "internship",
      "modeling",
      "modelling",
      "casting",
      "photoshoot",
      "brand collaboration"
    ],

    title:
      "Fake Opportunity Scam",

    risk:
      "CAUTION",

    response: `
      <strong>Problem detected:</strong> Possible fake job/opportunity concern.<br><br>

      <strong>Check:</strong><br>
      • Is the organization independently verifiable?<br>
      • Is there unusual pressure or an upfront payment request?<br>
      • Are they asking for unnecessary personal information?<br>
      • Does the offer come from an official channel?
    `
  },


  {
    keywords: [
      "deepfake",
      "ai photo",
      "fake video",
      "voice clone",
      "voice cloning"
    ],

    title:
      "AI / Deepfake Concern",

    risk:
      "CAUTION",

    response: `
      <strong>Problem detected:</strong> Possible AI-generated or manipulated content concern.<br><br>

      <strong>Suggested approach:</strong><br>
      • Avoid assuming a video, image or voice recording is genuine without verification.<br>
      • Preserve relevant links/account information.<br>
      • Verify unexpected content through an independent trusted channel.<br>
      • Use platform reporting options for manipulated or impersonating content where available.
    `
  }

];


function analyzeCyberQuery(query) {

  const lowerQuery =
    query.toLowerCase();

  let bestMatch = null;
  let highestScore = 0;


  cyberKnowledge.forEach(topic => {

    let score = 0;

    topic.keywords.forEach(keyword => {

      if (
        lowerQuery.includes(
          keyword.toLowerCase()
        )
      ) {
        score++;
      }

    });


    if (score > highestScore) {

      highestScore = score;
      bestMatch = topic;

    }

  });


  if (bestMatch) {

    return `
      <strong>${bestMatch.title}</strong>
      <br>

      <span class="tag danger">
        ${bestMatch.risk}
      </span>

      <br><br>

      ${bestMatch.response}
    `;

  }


  return `
    <strong>Rakshak AI:</strong><br><br>

    Main is query ko exact category mein match nahi kar paaya.
    Aap apni problem ko simple keywords mein dobara likh sakte hain,
    jaise: <em>fake account, hacked, scam, OTP, suspicious link,
    harassment, stalking, blackmail, fake job, deepfake</em>.
  `;

}


const chatMessages =
  document.getElementById("chatMessages");

const chatForm =
  document.getElementById("chatForm");

const chatInput =
  document.getElementById("chatInput");


function addChatMessage(
  text,
  type
) {

  const message =
    document.createElement("div");

  message.className =
    `message ${type}-message`;

  message.innerHTML = text;

  chatMessages.appendChild(
    message
  );

  chatMessages.scrollTop =
    chatMessages.scrollHeight;

}


function processChat(
  userText
) {

  if (!userText.trim()) return;

  addChatMessage(
    userText,
    "user"
  );

  chatInput.value = "";


  setTimeout(() => {

    const response =
      analyzeCyberQuery(
        userText
      );

    addChatMessage(
      `
        <strong>🛡️ Rakshak AI</strong>
        <br>
        ${response}
      `,
      "bot"
    );

  }, 400);

}


chatForm.addEventListener(
  "submit",
  event => {

    event.preventDefault();

    processChat(
      chatInput.value
    );

  }
);


document
  .querySelectorAll(".suggestion")
  .forEach(button => {

    button.addEventListener(
      "click",
      () => {

        processChat(
          button.textContent.trim()
        );

      }
    );

  });


/* ========================================
   SCAM MESSAGE SCANNER
======================================== */

document
  .getElementById("scanScam")
  .addEventListener("click", () => {

    const text =
      document
        .getElementById("scamText")
        .value
        .toLowerCase();


    const indicators = [];

    const riskWords = [
      "otp",
      "urgent",
      "immediately",
      "won",
      "prize",
      "payment",
      "upi",
      "click",
      "link",
      "verify",
      "refund",
      "bank",
      "password"
    ];


    riskWords.forEach(word => {

      if (
        text.includes(word)
      ) {

        indicators.push(word);

      }

    });


    const result =
      document.getElementById(
        "scanResult"
      );


    if (!text.trim()) {

      showToast(
        "Please enter a message first"
      );

      return;

    }


    let level =
      "LOW";

    if (
      indicators.length >= 4
    ) {
      level = "HIGH";
    } else if (
      indicators.length >= 2
    ) {
      level = "MEDIUM";
    }


    result.className =
      "scan-result show";


    result.innerHTML = `

      <strong>
        Risk Level: ${level}
      </strong>

      <br><br>

      <strong>Detected indicators:</strong>

      <br>

      ${
        indicators.length
          ? indicators
              .map(
                word =>
                  `• ${word}`
              )
              .join("<br>")
          : "No common local rule indicators detected."
      }

      <br><br>

      <strong>Safety Note:</strong>

      Do not treat this result as proof.
      Verify unexpected requests independently and avoid sharing sensitive information.

    `;


  });


/* ========================================
   CYBER QUIZ
======================================== */

const quizQuestions = [

  {
    question:
      "Which is a common phishing warning sign?",

    options: [
      "Unexpected message asking for urgent action",
      "A saved contact sending a normal greeting",
      "A bookmarked official website"
    ],

    answer: 0,

    explanation:
      "Unexpected urgency and requests for sensitive information can be phishing indicators."
  },


  {
    question:
      "Someone asks you for an OTP to 'secure' your account. What is the safest response?",

    options: [
      "Share it quickly",
      "Do not share the OTP and verify independently",
      "Post the OTP publicly"
    ],

    answer: 1,

    explanation:
      "Verification codes and OTPs should not be shared with unknown or unverified people."
  },


  {
    question:
      "Someone creates a fake profile using your photos. What is a useful first step?",

    options: [
      "Preserve relevant account details and use platform reporting tools",
      "Share your password with everyone",
      "Ignore all account security settings"
    ],

    answer: 0,

    explanation:
      "Preserving relevant information and using appropriate reporting tools can help document the issue."
  },


  {
    question:
      "Which is a possible fake job scam red flag?",

    options: [
      "An independently verifiable company with a normal process",
      "Pressure to pay an upfront fee immediately",
      "A clearly documented official application"
    ],

    answer: 1,

    explanation:
      "Unexpected upfront payment demands and pressure are common warning signs."
  },


  {
    question:
      "What is a safer approach to a suspicious link?",

    options: [
      "Enter passwords immediately",
      "Verify the destination independently before entering sensitive information",
      "Forward it to everyone"
    ],

    answer: 1,

    explanation:
      "Avoid entering sensitive information into unfamiliar pages and verify websites independently."
  }

];


let currentQuestion = 0;
let selectedAnswer = null;
let quizScore = 0;


const quizQuestion =
  document.getElementById("quizQuestion");

const quizOptions =
  document.getElementById("quizOptions");

const quizFeedback =
  document.getElementById("quizFeedback");

const questionNumber =
  document.getElementById("questionNumber");

const nextQuestion =
  document.getElementById("nextQuestion");

const progressFill =
  document.getElementById("progressFill");


function loadQuestion() {

  selectedAnswer = null;

  const question =
    quizQuestions[
      currentQuestion
    ];

  questionNumber.textContent =
    currentQuestion + 1;

  quizQuestion.textContent =
    question.question;

  quizOptions.innerHTML = "";

  quizFeedback.textContent = "";

  progressFill.style.width =
    `${(
      (currentQuestion + 1) /
      quizQuestions.length
    ) * 100}%`;


  question.options.forEach(
    (
      option,
      index
    ) => {

      const button =
        document.createElement(
          "button"
        );

      button.className =
        "quiz-option";

      button.textContent =
        option;

      button.addEventListener(
        "click",
        () => {

          if (
            selectedAnswer !== null
          ) return;

          selectedAnswer =
            index;

          const allOptions =
            document.querySelectorAll(
              ".quiz-option"
            );

          if (
            index === question.answer
          ) {

            button.classList.add(
              "correct"
            );

            quizScore++;

            quizFeedback.textContent =
              "✓ Correct! " +
              question.explanation;

          } else {

            button.classList.add(
              "wrong"
            );

            allOptions[
              question.answer
            ].classList.add(
              "correct"
            );

            quizFeedback.textContent =
              "Correct answer: " +
              question.options[
                question.answer
              ] +
              ". " +
              question.explanation;

          }

        }
      );

      quizOptions.appendChild(
        button
      );

    });


  nextQuestion.textContent =
    currentQuestion ===
    quizQuestions.length - 1
      ? "See Result"
      : "Next Question →";

}


nextQuestion.addEventListener(
  "click",
  () => {

    if (
      selectedAnswer === null
    ) {

      showToast(
        "Please choose an answer"
      );

      return;

    }


    currentQuestion++;


    if (
      currentQuestion >=
      quizQuestions.length
    ) {

      quizQuestion.innerHTML =
        `🎉 Quiz Complete!<br><br>
         Your Score: ${quizScore}/${quizQuestions.length}`;

      quizOptions.innerHTML = "";

      quizFeedback.textContent =
        "Keep learning and stay cyber-aware.";

      nextQuestion.textContent =
        "Restart Quiz";

      nextQuestion.onclick =
        restartQuiz;

      return;

    }


    loadQuestion();

  }
);


function restartQuiz() {

  currentQuestion = 0;
  quizScore = 0;
  selectedAnswer = null;

  nextQuestion.onclick = null;

  loadQuestion();

}


/* ========================================
   INITIALIZATION
======================================== */

renderContacts();
renderReports();
loadQuestion();


console.log(
  "RAKSHA Offline Safety MVP Loaded Successfully"
);