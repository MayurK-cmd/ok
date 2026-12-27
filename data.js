/* data.js — All chatbot content lives here. Classic script, no imports.
   To adapt for a real college, replace the strings below with verified
   information from that college's official brochure/portal. The demo
   text intentionally contains no real fees, dates, eligibility rules,
   phone numbers or email addresses. */
(function (global) {
  "use strict";

  var DATA = {
    demoLabel: "Illustrative demo data — not an official prospectus. Always verify fees, dates, eligibility and contact details on the college's official website or notice board.",

    globals: {
      welcome: {
        title: "Welcome to the College Admissions Helpdesk (demo)",
        lines: [
          "I can guide you through courses, eligibility, fees and scholarships, the application process, documents, admission dates, and contacting the admissions office.",
          "Choose a topic below, type its name or number, or type \"help\" to see the commands available in the current step."
        ]
      },
      alreadyHome: {
        title: "You are already at the main menu",
        lines: ["Choose a topic below, or type \"help\" for the available commands."]
      },
      invalid: {
        title: "That input is not valid at this step",
        lines: ["This helpdesk only accepts the options shown for the current step. Please pick one of them, or type \"help\"."]
      },
      tooLong: {
        title: "Input too long",
        lines: ["Please keep your message to 200 characters or fewer, then try again. Nothing was sent."]
      },
      exited: {
        title: "Session ended",
        lines: ["Thank you for using the admissions helpdesk demo. Type \"restart\" to start again."]
      },
      endedHint: {
        title: "This session has ended",
        lines: ["The only accepted command now is \"restart\". Type it to reopen the helpdesk at the main menu."]
      },
      helpIntro: "Commands available at this step:"
    },

    topics: [
      {
        id: "courses",
        label: "Courses",
        state: "COURSES",
        answerState: "ANSWER_COURSES",
        aliases: ["courses", "course", "programs", "programmes", "program", "subjects"],
        choices: [
          {
            id: "undergraduate",
            label: "Undergraduate courses",
            aliases: ["undergraduate", "ug", "bachelor", "bachelors", "bachelor's", "degree"],
            content: {
              title: "Undergraduate courses (sample categories)",
              lines: [
                "Sample categories only: B.A., B.Com., B.Sc. and BCA-style undergraduate programmes are typical examples a college prospectus lists.",
                "A real prospectus normally groups courses by faculty or department and states the duration and intake for each one.",
                "Check the official course list for the exact programme names offered in the admission year you are applying for."
              ],
              note: "Demo content — confirm programme names, duration and intake on the official portal."
            }
          },
          {
            id: "postgraduate",
            label: "Postgraduate courses",
            aliases: ["postgraduate", "pg", "master", "masters", "master's", "ma", "msc"],
            content: {
              title: "Postgraduate courses (sample categories)",
              lines: [
                "Sample categories only: M.A., M.Com., M.Sc. and MCA-style postgraduate programmes are typical examples.",
                "Postgraduate admission usually also depends on the qualifying degree and any entrance process stated in the official rules.",
                "Do not rely on this demo list — use the college's official programme list for your admission year."
              ],
              note: "Demo content — confirm eligibility and programme availability officially."
            }
          },
          {
            id: "certificates",
            label: "Certificates & short courses",
            aliases: ["certificates", "certificate", "short courses", "short course", "diploma"],
            content: {
              title: "Certificates and short courses (sample categories)",
              lines: [
                "Some colleges list short-term certificate or diploma courses alongside degree programmes.",
                "These may have different eligibility, duration and fee rules from degree programmes.",
                "Look for them under \"short-term programmes\" in the official prospectus, if your college offers them."
              ],
              note: "Demo content — availability varies by college and year."
            }
          }
        ]
      },
      {
        id: "eligibility",
        label: "Eligibility",
        state: "ELIGIBILITY",
        answerState: "ANSWER_ELIGIBILITY",
        aliases: ["eligibility", "eligible", "criteria", "requirements", "qualification"],
        choices: [
          {
            id: "undergraduate",
            label: "Undergraduate eligibility",
            aliases: ["undergraduate", "ug", "after 12th", "12th"],
            content: {
              title: "Undergraduate eligibility — how to check",
              lines: [
                "Eligibility normally depends on the programme: for example, a science degree may require specific subjects at the school-leaving level.",
                "The official rules usually state the minimum marks, required subjects, age or category conditions, and any entrance test.",
                "This demo cannot confirm whether you are eligible — read the eligibility section for your exact programme in the official prospectus."
              ],
              note: "Demo guidance only — never treat this as an eligibility decision."
            }
          },
          {
            id: "postgraduate",
            label: "Postgraduate eligibility",
            aliases: ["postgraduate", "pg", "after graduation", "masters"],
            content: {
              title: "Postgraduate eligibility — how to check",
              lines: [
                "Postgraduate eligibility normally requires a relevant bachelor's degree, sometimes with a minimum marks requirement.",
                "Some programmes additionally require an entrance examination or interview, as stated in the official rules.",
                "Check the programme's eligibility clause on the official portal before applying."
              ],
              note: "Demo guidance only — confirm the exact clause for your programme."
            }
          }
        ]
      },
      {
        id: "fees",
        label: "Fees & scholarships",
        state: "FEES",
        answerState: "ANSWER_FEES",
        aliases: ["fees", "fee", "tuition", "cost", "scholarships"],
        choices: [
          {
            id: "tuition",
            label: "Tuition fees",
            aliases: ["tuition", "tuition fees", "tuition fee"],
            content: {
              title: "Tuition fees — where to find the real figures",
              lines: [
                "This demo deliberately does not state any fee amount, because fees differ by programme, year and institution.",
                "The official fee structure in the prospectus or admission portal is the only reliable source for tuition figures.",
                "When you check, note whether the figure is per year or per semester, and whether it changes after the first year."
              ],
              note: "Demo guidance — verify all amounts officially before paying anything."
            }
          },
          {
            id: "other-charges",
            label: "Other charges",
            aliases: ["other charges", "other fees", "additional charges", "miscellaneous"],
            content: {
              title: "Other charges to look for",
              lines: [
                "Beyond tuition, colleges may charge admission, examination, library, laboratory or development fees — each listed separately in the official fee structure.",
                "Ask whether charges such as refundable deposits are one-time, and what the refund policy is.",
                "Never pay amounts quoted by unofficial sources; pay only through channels named in the official notice."
              ],
              note: "Demo guidance — the official fee table is authoritative."
            }
          },
          {
            id: "scholarships",
            label: "Scholarships",
            aliases: ["scholarships", "scholarship", "freeship", "concession"],
            content: {
              title: "Scholarships — how to check",
              lines: [
                "Scholarships and freeships are usually governed by government or institutional schemes with their own eligibility and renewal rules.",
                "The admissions office or official scholarship notice will list the schemes, documents required and deadlines.",
                "Apply only through the official portal and keep copies of every acknowledgement."
              ],
              note: "Demo guidance — scheme availability and rules must be verified officially."
            }
          }
        ]
      },
      {
        id: "apply",
        label: "Application process",
        state: "APPLY",
        answerState: "ANSWER_APPLY",
        aliases: ["apply", "application", "admission process", "process", "how to apply"],
        choices: [
          {
            id: "steps",
            label: "Steps to apply",
            aliases: ["steps", "step by step", "procedure"],
            content: {
              title: "Application steps (typical sequence)",
              lines: [
                "1. Read the prospectus and confirm programme eligibility and the application dates.",
                "2. Register on the official admission portal using your own details and keep the login safe.",
                "3. Fill the form carefully, upload the required documents, and review everything before submitting.",
                "4. Pay any application fee only through the official payment channel, then save the receipt and application number."
              ],
              note: "Demo guidance — follow the exact steps in the official instructions for your year."
            }
          },
          {
            id: "status",
            label: "Application status",
            aliases: ["status", "application status", "check status", "result"],
            content: {
              title: "Checking your application status",
              lines: [
                "Application status is normally shown on the official admission portal after you sign in — this demo has no live access to any portal.",
                "If the status is unclear, contact the admissions office using the official channels listed there.",
                "Keep your application number and registered mobile/email handy; never share passwords with anyone."
              ],
              note: "Demo guidance — this chatbot cannot check real application status."
            }
          }
        ]
      },
      {
        id: "documents",
        label: "Documents",
        state: "DOCUMENTS",
        answerState: "ANSWER_DOCUMENTS",
        aliases: ["documents", "document", "required documents", "papers"],
        choices: [
          {
            id: "required",
            label: "Required documents",
            aliases: ["required", "required documents", "list", "checklist"],
            content: {
              title: "Documents usually required (verify the official list)",
              lines: [
                "Typical lists include the application form, recent photographs, mark sheets and certificates of the qualifying examination, identity proof, and category/caste certificate if applicable.",
                "Transfer or migration certificates and gap certificates may be required in some cases.",
                "The official checklist for your programme and year is authoritative — prepare originals plus photocopies/scans as instructed."
              ],
              note: "Demo guidance — document lists change; always use the official checklist."
            }
          },
          {
            id: "verification",
            label: "Document verification",
            aliases: ["verification", "verify", "scrutiny", "checking"],
            content: {
              title: "Document verification — what to expect",
              lines: [
                "Institutions typically verify originals against the copies submitted and may reject an application if documents do not match.",
                "Bring originals plus the copies specified in the notice, and reach the venue with your application receipt.",
                "If a document is missing, ask the admissions office about the official correction or deficiency process instead of relying on informal advice."
              ],
              note: "Demo guidance — follow the verification notice issued officially."
            }
          }
        ]
      },
      {
        id: "dates",
        label: "Admission dates",
        state: "DATES",
        answerState: "ANSWER_DATES",
        aliases: ["dates", "date", "deadlines", "deadline", "schedule", "important dates"],
        choices: [
          {
            id: "schedule",
            label: "Important dates",
            aliases: ["schedule", "important dates", "dates", "deadlines"],
            content: {
              title: "Admission dates — where the real schedule is published",
              lines: [
                "This demo states no dates, because admission schedules are announced afresh for each academic year.",
                "Application opening/closing dates, entrance-test dates, merit-list dates and fee-payment deadlines are normally published in the official admission notice.",
                "Download or screenshot the official schedule and note the time as well as the date."
              ],
              note: "Demo guidance — rely only on the official notice for dates and times."
            }
          },
          {
            id: "updates",
            label: "Notices & updates",
            aliases: ["updates", "update", "notices", "notice", "announcements"],
            content: {
              title: "Notices and updates",
              lines: [
                "Extensions, corrections and merit-list announcements are usually posted on the official website or admission portal.",
                "Check the portal regularly after applying, and keep the email/mobile you registered active.",
                "If a notice seems to conflict with an earlier one, the latest official notice normally prevails — confirm with the admissions office if unsure."
              ],
              note: "Demo guidance — unofficial social-media posts are not authoritative."
            }
          }
        ]
      },
      {
        id: "contact",
        label: "Contact admissions office",
        state: "CONTACT",
        answerState: "ANSWER_CONTACT",
        aliases: ["contact", "contact office", "phone", "email", "helpdesk", "office"],
        choices: [
          {
            id: "office",
            label: "Admissions office",
            aliases: ["office", "admissions office", "address", "where"],
            content: {
              title: "Visiting the admissions office",
              lines: [
                "This demo has no real address or phone number to share.",
                "The official website's \"contact\" or \"admissions\" page lists the office address, working hours and official phone/email.",
                "When you visit, carry your application number and relevant documents, and note the reference number of any advice you receive."
              ],
              note: "Demo guidance — use only contact details published on the official website."
            }
          },
          {
            id: "channels",
            label: "Contact channels",
            aliases: ["channels", "phone", "email", "online", "support"],
            content: {
              title: "Official contact channels — choosing the right one",
              lines: [
                "Use the channels named on the official admission portal: typically an official email, a published phone/helpdesk number, or an in-person enquiry.",
                "For application-status questions, the signed-in portal is usually the correct channel.",
                "Never share passwords or OTPs; a genuine office will not ask for them."
              ],
              note: "Demo guidance — beware of unofficial contacts charging for help."
            }
          }
        ]
      }
    ]
  };

  global.ADMISSIONS_DATA = DATA;
  if (typeof module !== "undefined" && module.exports) {
    module.exports = DATA;
  }
})(typeof window !== "undefined" ? window : globalThis);
