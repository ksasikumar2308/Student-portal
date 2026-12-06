import { useEffect, useState } from 'react';
import './App.css';
import { db } from "./firebase";
import { collection, doc, setDoc, onSnapshot } from "firebase/firestore";

const STORAGE_KEY = 'student_portal_records_v9';
const USERS_KEY = 'student_portal_users_v9';
const SESSION_KEY = 'student_portal_session_v9';
const CHAT_KEY = 'student_portal_study_chat_v6';
const MAIL_LOG_KEY = 'student_portal_mail_log_v5';
const PW_REQ_KEY = 'student_portal_pw_requests_v5';

// College departments
const DEPARTMENT_SUGGESTIONS = [
  'Computer Science (CS)',
  'Information Technology (IT)',
  'Electronics & Communication (ECE)',
  'Mechanical Engineering (MECH)',
  'Civil Engineering (CIVIL)',
  'English & Arts',
  'Commerce',
  'Mathematics & Science',
  'Computer Applications (BCA)',
];

// College classes / year options (no section)
const CLASS_SUGGESTIONS = [
  'I Year',
  'II Year',
  'III Year',
  'IV Year',
];

const THREE_YEAR_CLASSES = [
  'I Year',
  'II Year',
  'III Year',
];

const FOUR_YEAR_CLASSES = [
  'I Year',
  'II Year',
  'III Year',
  'IV Year',
];

// Year options mapped per department so selecting a department suggests suitable years
const YEARS_BY_DEPARTMENT = {
  'Computer Science (CS)': FOUR_YEAR_CLASSES,
  'Information Technology (IT)': FOUR_YEAR_CLASSES,
  'Electronics & Communication (ECE)': FOUR_YEAR_CLASSES,
  'Mechanical Engineering (MECH)': FOUR_YEAR_CLASSES,
  'Civil Engineering (CIVIL)': FOUR_YEAR_CLASSES,
  'English & Arts': THREE_YEAR_CLASSES,
  'Commerce': THREE_YEAR_CLASSES,
  'Mathematics & Science': THREE_YEAR_CLASSES,
  'Computer Applications (BCA)': THREE_YEAR_CLASSES,
};

function getYearsForCourse(courseValue) {
  const clean = (courseValue || '').trim().toLowerCase();
  if (!clean) return null;
  if (
    clean.includes('engineering') ||
    clean.includes('b.e') ||
    clean.includes('b.tech')
  ) {
    return FOUR_YEAR_CLASSES;
  }
  if (
    clean.includes('(arts)') ||
    clean.includes('b.a') ||
    clean.includes('b.sc') ||
    clean.includes('bca') ||
    clean.includes('b.com') ||
    clean.includes('bba')
  ) {
    return THREE_YEAR_CLASSES;
  }
  return null;
}

function getYearsForDepartment(deptValue, courseValue = '') {
  const courseYears = getYearsForCourse(courseValue);
  if (courseYears) return courseYears;

  const clean = (deptValue || '').trim();
  if (!clean) return CLASS_SUGGESTIONS;
  if (YEARS_BY_DEPARTMENT[clean]) {
    return YEARS_BY_DEPARTMENT[clean];
  }
  const lower = clean.toLowerCase();
  if (
    lower.includes('engineering') ||
    lower.includes('(cs)') ||
    lower.includes('(it)') ||
    lower.includes('(ece)') ||
    lower.includes('(mech)') ||
    lower.includes('(civil)')
  ) {
    return FOUR_YEAR_CLASSES;
  }
  if (
    lower.includes('arts') ||
    lower.includes('english') ||
    lower.includes('commerce') ||
    lower.includes('science') ||
    lower.includes('bca')
  ) {
    return THREE_YEAR_CLASSES;
  }
  return CLASS_SUGGESTIONS;
}

// Courses mapped per department so selecting a department shows matching courses
const COURSES_BY_DEPARTMENT = {
  'Computer Science (CS)': [
    'B.E Computer Science (Engineering)',
    'B.Sc Computer Science',
  ],
  'Information Technology (IT)': [
    'B.Tech Information Technology (Engineering)',
    'B.Sc Information Technology',
  ],
  'Electronics & Communication (ECE)': [
    'B.E Electronics & Communication (Engineering)',
  ],
  'Mechanical Engineering (MECH)': [
    'B.Tech Mechanical Engineering',
  ],
  'Civil Engineering (CIVIL)': [
    'B.E Civil Engineering',
  ],
  'English & Arts': [
    'B.A English (Arts)',
    'B.A Economics (Arts)',
    'B.A History (Arts)',
  ],
  'Commerce': [
    'B.Com',
    'BBA',
  ],
  'Mathematics & Science': [
    'B.Sc Mathematics',
    'B.Sc Computer Science',
  ],
  'Computer Applications (BCA)': [
    'BCA',
  ],
};

// All engineering, arts, commerce, science & computer college courses
const ALL_COURSE_SUGGESTIONS = [
  'B.E Computer Science (Engineering)',
  'B.Tech Information Technology (Engineering)',
  'B.E Electronics & Communication (Engineering)',
  'B.Tech Mechanical Engineering',
  'B.E Civil Engineering',
  'B.A English (Arts)',
  'B.A Economics (Arts)',
  'B.A History (Arts)',
  'B.Sc Computer Science',
  'B.Sc Mathematics',
  'BCA',
  'B.Com',
  'BBA',
];

function getCoursesForDepartment(deptValue) {
  const clean = (deptValue || '').trim();
  if (!clean) return ALL_COURSE_SUGGESTIONS;
  if (COURSES_BY_DEPARTMENT[clean]) {
    return COURSES_BY_DEPARTMENT[clean];
  }
  const lower = clean.toLowerCase();
  const matched = ALL_COURSE_SUGGESTIONS.filter((c) =>
    c.toLowerCase().includes(lower)
  );
  return matched.length > 0 ? matched : ALL_COURSE_SUGGESTIONS;
}

// Separate college academic activity options
const ACTIVITY_SUGGESTIONS = [
  'Assignment',
  ' Record Notes',
  'Subject Notes',
  'Unit Test',
  'Mini Project',
  'Seminar',
  'Presentation',
  'Viva & Submission',
];

const CHAT_SUGGESTIONS = [
  'Assignment submission doubt',
  'Lab practical schedule',
  'Exam syllabus & important topics',
  'Mini project guidance',
];

const TUTOR_MAIL_TEMPLATES = [
  {
    label: 'Complete assignment soon',
    subject: 'Assignment Reminder',
    body: 'Please complete your pending assignment soon and submit it for study review.',
  },
  {
    label: 'Lab record pending',
    subject: 'Lab Practical Update',
    body: 'Kindly update your lab record and practical notes before the next class.',
  },
  {
    label: 'Exam preparation notice',
    subject: 'Exam Study Notice',
    body: 'Please revise the exam syllabus and important study topics on schedule.',
  },
];

const STUDY_KEYWORDS = [
  'assignment',
  'lab',
  'practical',
  'project',
  'exam',
  'test',
  'quiz',
  'course',
  'syllabus',
  'notes',
  'study',
  'subject',
  'class',
  'seminar',
  'homework',
  'lecture',
  'submission',
  'deadline',
  'topic',
  'chapter',
  'complete',
  'pending',
  'viva',
  'record',
  'internal',
  'engineering',
  'arts',
  'presentation',
];

const LOWERCASE_EMAIL_REGEX = /^[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}$/;
const STRONG_PASSWORD_REGEX = /^(?=.*[A-Za-z])(?=.*\d)(?=.*[^A-Za-z0-9]).{6,}$/;

function formatDateTimeNow() {
  const now = new Date();
  const datePart = now.toLocaleDateString([], {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
  const timePart = now.toLocaleTimeString([], {
    hour: '2-digit',
    minute: '2-digit',
  });
  return `${datePart} · ${timePart}`;
}

function validateEmailNoCapitals(rawValue) {
  const trimmed = rawValue.trim();
  if (!trimmed || /\s/.test(trimmed)) {
    return { ok: false, error: 'Please enter a valid Email ID without spaces.' };
  }
  if (/[A-Z]/.test(trimmed)) {
    return {
      ok: false,
      error: 'Capital letters are not allowed in Email ID. Use lowercase only.',
    };
  }
  if (!LOWERCASE_EMAIL_REGEX.test(trimmed)) {
    return {
      ok: false,
      error: 'Invalid Email ID format. Please enter a valid lowercase email address.',
    };
  }
  return { ok: true, email: trimmed };
}

function isStrongPassword(value) {
  return STRONG_PASSWORD_REGEX.test(value);
}

function isStudyText(text) {
  const lower = text.toLowerCase();
  return STUDY_KEYWORDS.some((word) => lower.includes(word));
}

function createMathCaptcha() {
  const a = Math.floor(Math.random() * 8) + 2;
  const b = Math.floor(Math.random() * 7) + 1;
  return {
    question: `${a} + ${b}`,
    answer: String(a + b),
  };
}

function compareRollNumbers(aRoll, bRoll) {
  return String(aRoll || '').localeCompare(String(bRoll || ''), undefined, {
    numeric: true,
    sensitivity: 'base',
  });
}

const initialUsers = [
  {
    id: 1,
    name: 'Portal Admin',
    email: 'admin.portal@edu.in',
    password: 'Admin@123',
    role: 'admin',
  },
  {
    id: 101,
    name: 'Tutor Member',
    email: 'tutor.portal@edu.in',
    password: 'Change@123',
    role: 'tutor',
  },
];

const initialStudents = [];

function safeLower(val) {
  return typeof val === 'string' ? val.trim().toLowerCase() : '';
}

function normalizeUsers(list) {
  if (!Array.isArray(list)) return initialUsers;
  const cleaned = list
    .filter((u) => u && typeof u === 'object' && safeLower(u.email))
    .map((u) => ({
      id: u.id ?? Date.now() + Math.random(),
      name: typeof u.name === 'string' && u.name.trim() ? u.name.trim() : 'User',
      email: safeLower(u.email),
      password: typeof u.password === 'string' ? u.password : '',
      role: u.role === 'teacher' ? 'tutor' : u.role || 'student',
    }));
  return cleaned.length > 0 ? cleaned : initialUsers;
}

function App() {
  const [users, setUsers] = useState(() => {
    try {
      const saved = localStorage.getItem(USERS_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        return parsed.length > 0 ? normalizeUsers(parsed) : initialUsers;
      }
      return initialUsers;
    } catch {
      return initialUsers;
    }
  });

  const [currentUser, setCurrentUser] = useState(() => {
    try {
      const saved = localStorage.getItem(SESSION_KEY);
      return saved ? normalizeSession(JSON.parse(saved)) : null;
    } catch {
      return null;
    }
  });

  const [zoomedPhoto, setZoomedPhoto] = useState(null);

  const [authMode, setAuthMode] = useState('login');
  const [authName, setAuthName] = useState('');
  const [authEmail, setAuthEmail] = useState('');
  const [authPassword, setAuthPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [authError, setAuthError] = useState('');
  const [authSuccess, setAuthSuccess] = useState('');

  const [passwordRequests, setPasswordRequests] = useState(() => {
    try {
      const saved = localStorage.getItem(PW_REQ_KEY);
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  const [authCaptcha, setAuthCaptcha] = useState(() => createMathCaptcha());
  const [authCaptchaInput, setAuthCaptchaInput] = useState('');

  const [formCaptcha, setFormCaptcha] = useState(() => createMathCaptcha());
  const [formCaptchaInput, setFormCaptchaInput] = useState('');
  const [fileInputKey, setFileInputKey] = useState(0);

  const [showAccountSettings, setShowAccountSettings] = useState(false);
  const [newAccountEmail, setNewAccountEmail] = useState('');
  const [newAccountPassword, setNewAccountPassword] = useState('');
  const [accountMsg, setAccountMsg] = useState('');

  const [showAddTutor, setShowAddTutor] = useState(false);
  const [tutorNameInput, setTutorNameInput] = useState('');
  const [tutorEmailInput, setTutorEmailInput] = useState('');
  const [tutorPassInput, setTutorPassInput] = useState('');
  const [adminTutorMsg, setAdminTutorMsg] = useState('');

  const [students, setStudents] = useState(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      return saved ? JSON.parse(saved) : initialStudents;
    } catch {
      return initialStudents;
    }
  });

  const [mailNotices, setMailNotices] = useState(() => {
    try {
      const saved = localStorage.getItem(MAIL_LOG_KEY);
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });
  const [showStudentAlertPanel, setShowStudentAlertPanel] = useState(false);

  const [chatMessages, setChatMessages] = useState(() => {
    try {
      const saved = localStorage.getItem(CHAT_KEY);
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });
  const [chatInput, setChatInput] = useState('');
  const [chatAlert, setChatAlert] = useState('');
  const [editingChatId, setEditingChatId] = useState(null);
  const [editingChatText, setEditingChatText] = useState('');

  // Tutor / Admin search, year/class filter, department filter & status filter
  const [searchTerm, setSearchTerm] = useState('');
  const [yearFilter, setYearFilter] = useState('All');
  const [deptFilter, setDeptFilter] = useState('All');
  const [statusFilter, setStatusFilter] = useState('All');

  // Student / Tutor / Admin form state
  const [name, setName] = useState('');
  const [studentEmail, setStudentEmail] = useState('');
  const [rollNo, setRollNo] = useState('');
  const [dept, setDept] = useState('');
  const [showDeptMenu, setShowDeptMenu] = useState(false);
  const [className, setClassName] = useState('');
  const [showClassMenu, setShowClassMenu] = useState(false);
  const [course, setCourse] = useState('');
  const [showCourseMenu, setShowCourseMenu] = useState(false);
  const [activity, setActivity] = useState('');
  const [showActivityMenu, setShowActivityMenu] = useState(false);
  const [status, setStatus] = useState('Pending');
  const [photoData, setPhotoData] = useState('');
  const [detailsChecked, setDetailsChecked] = useState(false);
  const [formAlert, setFormAlert] = useState('');
  const [formSuccess, setFormSuccess] = useState('');

  const [editingId, setEditingId] = useState(null);
  const [editForm, setEditForm] = useState({
    name: '',
    email: '',
    rollNo: '',
    dept: '',
    className: '',
    course: '',
    activity: '',
    status: 'Pending',
  });

  const [showEditDeptMenu, setShowEditDeptMenu] = useState(false);
  const [showEditClassMenu, setShowEditClassMenu] = useState(false);
  const [showEditCourseMenu, setShowEditCourseMenu] = useState(false);
  const [showEditActivityMenu, setShowEditActivityMenu] = useState(false);

  const [mailRecipientEmail, setMailRecipientEmail] = useState('');
  const [mailSubject, setMailSubject] = useState('');
  const [mailBody, setMailBody] = useState('');
  const [mailAttachment, setMailAttachment] = useState(null);
  const [mailFileKey, setMailFileKey] = useState(0);
  const [mailAlert, setMailAlert] = useState('');
  const [mailSuccess, setMailSuccess] = useState('');

  const closeAllDropdowns = () => {
    setShowDeptMenu(false);
    setShowClassMenu(false);
    setShowCourseMenu(false);
    setShowActivityMenu(false);
  };

  const closeEditDropdowns = () => {
    setShowEditDeptMenu(false);
    setShowEditClassMenu(false);
    setShowEditCourseMenu(false);
    setShowEditActivityMenu(false);
  };

  const clearStudentEntryForm = (userObj) => {
    setRollNo('');
    setDept('');
    setClassName('');
    setCourse('');
    setActivity('');
    setStatus('Pending');
    setPhotoData('');
    setFileInputKey((prev) => prev + 1);
    setDetailsChecked(false);
    closeAllDropdowns();
    setFormAlert('');
    setFormCaptchaInput('');
    if (userObj && userObj.role === 'student') {
      setName(userObj.name);
      setStudentEmail(userObj.email);
    } else {
      setName('');
      setStudentEmail('');
    }
  };

  useEffect(() => {
    const handleStorageChange = (e) => {
      try {
        if (e.key === USERS_KEY && e.newValue) {
          setUsers(normalizeUsers(JSON.parse(e.newValue)));
        }
        if (e.key === STORAGE_KEY && e.newValue) {
          setStudents(JSON.parse(e.newValue));
        }
        if (e.key === CHAT_KEY && e.newValue) {
          setChatMessages(JSON.parse(e.newValue));
        }
        if (e.key === MAIL_LOG_KEY && e.newValue) {
          setMailNotices(JSON.parse(e.newValue));
        }
        if (e.key === PW_REQ_KEY && e.newValue) {
          setPasswordRequests(JSON.parse(e.newValue));
        }
      } catch {
        // Ignore sync parse errors
      }
    };
    window.addEventListener('storage', handleStorageChange);
    return () => window.removeEventListener('storage', handleStorageChange);
  }, []);

  const [cloudReady, setCloudReady] = useState(false);

  useEffect(() => {
    const unsubStudents = onSnapshot(doc(db, "portalState", "students"), (snap) => {
      if (snap.exists() && Array.isArray(snap.data().items)) {
        setStudents(snap.data().items);
      }
      setCloudReady(true);
    });

    const unsubChat = onSnapshot(doc(db, "portalState", "chat"), (snap) => {
      if (snap.exists() && Array.isArray(snap.data().items)) {
        setChatMessages(snap.data().items);
      }
    });

    const unsubUsers = onSnapshot(doc(db, "portalState", "users"), (snap) => {
      if (snap.exists() && Array.isArray(snap.data().items)) {
        setUsers(normalizeUsers(snap.data().items));
      }
    });

    const unsubMail = onSnapshot(doc(db, "portalState", "mail"), (snap) => {
      if (snap.exists() && Array.isArray(snap.data().items)) {
        setMailNotices(snap.data().items);
      }
    });

    return () => {
      unsubStudents();
      unsubChat();
      unsubUsers();
      unsubMail();
    };
  }, []);
const cleanForFirestore = (value) => JSON.parse(JSON.stringify(value));

useEffect(() => {
  if (!cloudReady) return;
  try {
    setDoc(doc(db, "portalState", "students"), { items: cleanForFirestore(students) }, { merge: true }).catch((err) => console.error("Firestore error:", err));
  } catch (err) {
    console.error("Firestore sync error:", err);
  }
}, [students, cloudReady]);

useEffect(() => {
  if (!cloudReady) return;
  try {
    setDoc(doc(db, "portalState", "chat"), { items: cleanForFirestore(chatMessages) }, { merge: true }).catch((err) => console.error("Firestore error:", err));
  } catch (err) {
    console.error("Firestore sync error:", err);
  }
}, [chatMessages, cloudReady]);

useEffect(() => {
  if (!cloudReady) return;
  try {
    setDoc(doc(db, "portalState", "users"), { items: cleanForFirestore(users) }, { merge: true }).catch((err) => console.error("Firestore error:", err));
  } catch (err) {
    console.error("Firestore sync error:", err);
  }
}, [users, cloudReady]);

useEffect(() => {
  if (!cloudReady) return;
  try {
    setDoc(doc(db, "portalState", "mail"), { items: cleanForFirestore(mailNotices) }, { merge: true }).catch((err) => console.error("Firestore error:", err));
  } catch (err) {
    console.error("Firestore sync error:", err);
  }
}, [mailNotices, cloudReady]);

  useEffect(() => {
    try {
      localStorage.setItem(USERS_KEY, JSON.stringify(users));
    } catch {
      // Ignore storage quota error
    }
  }, [users]);

  useEffect(() => {
    try {
      localStorage.setItem(SESSION_KEY, JSON.stringify(currentUser));
    } catch {
      // Ignore storage quota error
    }
  }, [currentUser]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(students));
    } catch {
      // Ignore storage quota error
    }
  }, [students]);

  useEffect(() => {
    try {
      localStorage.setItem(CHAT_KEY, JSON.stringify(chatMessages));
    } catch {
      // Ignore storage quota error
    }
  }, [chatMessages]);

  useEffect(() => {
    try {
      localStorage.setItem(MAIL_LOG_KEY, JSON.stringify(mailNotices));
    } catch {
      // Ignore storage quota error
    }
  }, [mailNotices]);

  useEffect(() => {
    try {
      localStorage.setItem(PW_REQ_KEY, JSON.stringify(passwordRequests));
    } catch {
      // Ignore storage quota error
    }
  }, [passwordRequests]);

  useEffect(() => {
    if (!formSuccess && !authSuccess && !accountMsg && !mailSuccess && !adminTutorMsg) return;
    const timer = setTimeout(() => {
      setFormSuccess('');
      setAuthSuccess('');
      setAccountMsg('');
      setMailSuccess('');
      setAdminTutorMsg('');
    }, 3000);
    return () => clearTimeout(timer);
  }, [formSuccess, authSuccess, accountMsg, mailSuccess, adminTutorMsg]);

  const resetAuthMessages = () => {
    setAuthError('');
    setAuthSuccess('');
  };

  const refreshAuthCaptcha = () => {
    setAuthCaptcha(createMathCaptcha());
    setAuthCaptchaInput('');
  };

  const refreshFormCaptcha = () => {
    setFormCaptcha(createMathCaptcha());
    setFormCaptchaInput('');
  };

  const switchAuthMode = (mode) => {
    setAuthMode(mode);
    setAuthName('');
    setAuthEmail('');
    setAuthPassword('');
    setNewPassword('');
    setShowPassword(false);
    resetAuthMessages();
    refreshAuthCaptcha();
  };
const handleSignUp = (e) => {
    e.preventDefault();
    resetAuthMessages();

    const cleanName = authName.trim();
    const emailCheck = validateEmailNoCapitals(authEmail);

    if (!cleanName || !emailCheck.ok || !authPassword) {
      setAuthError(
        !emailCheck.ok
          ? emailCheck.error
          : 'Please fill in Name, Email ID, and Password.'
      );
      return;
    }

    if (authCaptchaInput.trim() !== authCaptcha.answer) {
      setAuthError('Captcha answer is incorrect. Please try again.');
      refreshAuthCaptcha();
      return;
    }

    if (!isStrongPassword(authPassword)) {
      setAuthError(
        'Password must have at least 6 characters including letters, numbers, and a symbol.'
      );
      return;
    }

    const cleanEmail = emailCheck.email;
    const emailAlreadyExists = users.some(
      (u) => safeLower(u?.email) === cleanEmail
    );
    if (emailAlreadyExists) {
      setAuthError(
        'This Email ID is already registered. Duplicate Email IDs are not allowed.'
      );
      return;
    }

    const newStudent = {
      id: Date.now(),
      name: cleanName,
      email: cleanEmail,
      password: authPassword,
      role: 'student',
    };

    setUsers((prev) => [...prev, newStudent]);
    setCurrentUser(newStudent);
    clearStudentEntryForm(newStudent);
    setNewAccountEmail(cleanEmail);
    setNewAccountPassword('');
    setMailRecipientEmail(
      users.find((u) => u?.role === 'tutor' && safeLower(u?.email))?.email || ''
    );
    setAuthName('');
    setAuthEmail('');
    setAuthPassword('');
    refreshAuthCaptcha();
  };

  const handleLogin = (e) => {
    e.preventDefault();
    resetAuthMessages();

    const emailCheck = validateEmailNoCapitals(authEmail);
    if (!emailCheck.ok) {
      setAuthError(emailCheck.error);
      return;
    }

    if (authCaptchaInput.trim() !== authCaptcha.answer) {
      setAuthError('Captcha answer is incorrect. Please try again.');
      refreshAuthCaptcha();
      return;
    }

    const cleanEmail = emailCheck.email;
    const matchedUser = users.find(
      (u) => safeLower(u?.email) === cleanEmail && u?.password === authPassword
    );

    if (!matchedUser) {
      setAuthError('Invalid Email ID or Password.');
      refreshAuthCaptcha();
      return;
    }

    const normalizedUser = normalizeSession(matchedUser);
    setCurrentUser(normalizedUser);
    clearStudentEntryForm(normalizedUser);
    setNewAccountEmail(normalizedUser.email);
    setNewAccountPassword('');
    setMailRecipientEmail(
      normalizedUser.role === 'student'
        ? users.find((u) => u?.role === 'tutor' && safeLower(u?.email))?.email || ''
        : ''
    );
    setAuthEmail('');
    setAuthPassword('');
    refreshAuthCaptcha();
  };

  const handleForgotPassword = (e) => {
    e.preventDefault();
    resetAuthMessages();

    const emailCheck = validateEmailNoCapitals(authEmail);
    if (!emailCheck.ok) {
      setAuthError(emailCheck.error);
      return;
    }

    if (!isStrongPassword(newPassword)) {
      setAuthError(
        'New password must include letters, numbers, and a symbol.'
      );
      return;
    }

    const cleanEmail = emailCheck.email;
    const matchedAccount = users.find(
      (u) => u.email.toLowerCase() === cleanEmail
    );

    if (!matchedAccount) {
      setAuthError('No account found with this Email ID.');
      return;
    }

    if (matchedAccount.role === 'admin') {
      setAuthError('Admin password cannot be requested from here.');
      return;
    }

    setPasswordRequests((prev) => [
      {
        id: Date.now(),
        email: cleanEmail,
        role: matchedAccount.role,
        newPassword,
        time: formatDateTimeNow(),
      },
      ...prev.filter((r) => r.email !== cleanEmail),
    ]);

    setAuthEmail('');
    setNewPassword('');
    setAuthMode('login');
    refreshAuthCaptcha();
    setAuthSuccess(
      matchedAccount.role === 'tutor'
        ? 'Tutor password change request sent to Admin.'
        : 'Password change request sent to Tutor & Admin.'
    );
  };

  const handleApprovePasswordReset = (req) => {
    const isAdminUser = currentUser?.role === 'admin';
    const isTutorUser = currentUser?.role === 'tutor';
    if (!isAdminUser && !(isTutorUser && req.role === 'student')) return;

    setUsers((prev) =>
      prev.map((u) =>
        u.email.toLowerCase() === req.email.toLowerCase()
          ? { ...u, password: req.newPassword }
          : u
      )
    );
    setPasswordRequests((prev) => prev.filter((r) => r.id !== req.id));
    setFormSuccess(`Password updated for ${req.email}.`);
  };

  const handleCreateTutorByAdmin = (e) => {
    e.preventDefault();
    setAdminTutorMsg('');
    if (currentUser?.role !== 'admin') return;

    const cleanName = tutorNameInput.trim();
    const emailCheck = validateEmailNoCapitals(tutorEmailInput);
    if (!cleanName || !emailCheck.ok) {
      setAdminTutorMsg(
        !emailCheck.ok ? emailCheck.error : 'Please enter Tutor Name and Email ID.'
      );
      return;
    }

    if (!isStrongPassword(tutorPassInput)) {
      setAdminTutorMsg(
        'Tutor password must include letters, numbers, and a symbol.'
      );
      return;
    }

    const cleanEmail = emailCheck.email;
    const exists = users.some((u) => u.email.toLowerCase() === cleanEmail);
    if (exists) {
      setAdminTutorMsg('This Email ID is already registered.');
      return;
    }

    setUsers((prev) => [
      ...prev,
      {
        id: Date.now(),
        name: cleanName,
        email: cleanEmail,
        password: tutorPassInput,
        role: 'tutor',
      },
    ]);

    setTutorNameInput('');
    setTutorEmailInput('');
    setTutorPassInput('');
    setAdminTutorMsg(`New Tutor account created for ${cleanEmail}.`);
  };

  const handleUpdateAccountCredentials = (e) => {
    e.preventDefault();
    setAccountMsg('');

    const emailCheck = validateEmailNoCapitals(newAccountEmail);
    if (!emailCheck.ok) {
      setAccountMsg(emailCheck.error);
      return;
    }

    const cleanNewEmail = emailCheck.email;
    const duplicate = users.some(
      (u) => u.email.toLowerCase() === cleanNewEmail && u.id !== currentUser.id
    );
    if (duplicate) {
      setAccountMsg('That Email ID is already in use.');
      return;
    }

    const finalPass = newAccountPassword.trim()
      ? newAccountPassword.trim()
      : currentUser.password;

    if (!isStrongPassword(finalPass)) {
      setAccountMsg(
        'Password must contain letters, numbers, and a symbol.'
      );
      return;
    }

    const oldEmail = currentUser.email.toLowerCase();

    setUsers((prev) =>
      prev.map((u) =>
        u.id === currentUser.id
          ? { ...u, email: cleanNewEmail, password: finalPass }
          : u
      )
    );
    setCurrentUser((prev) => ({
      ...prev,
      email: cleanNewEmail,
      password: finalPass,
    }));

    if (currentUser.role === 'student') {
      setStudentEmail(cleanNewEmail);
      setStudents((prev) =>
        prev.map((s) =>
          s.email && s.email.toLowerCase() === oldEmail
            ? { ...s, email: cleanNewEmail }
            : s
        )
      );
    }

    setNewAccountPassword('');
    setAccountMsg('Email ID and Password updated successfully.');
  };

  const handleLogout = () => {
    clearStudentEntryForm(null);
    setCurrentUser(null);
    closeEditDropdowns();
    setEditingId(null);
    setShowAccountSettings(false);
    setShowAddTutor(false);
    setShowStudentAlertPanel(false);
    setZoomedPhoto(null);
    setYearFilter('All');
    setDeptFilter('All');
    setStatusFilter('All');
    setFormSuccess('');
    setMailRecipientEmail('');
    setMailSubject('');
    setMailBody('');
    setMailAttachment(null);
    setMailAlert('');
    setMailSuccess('');
    setChatAlert('');
    refreshAuthCaptcha();
  };

  const handlePhotoUpload = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      setFormAlert('Please select a valid image file (JPG, PNG, etc.).');
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setPhotoData(reader.result);
        setFormAlert('');
      }
    };
    reader.readAsDataURL(file);
  };

  const handleMailAttachment = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setMailAttachment({
          name: file.name,
          type: file.type,
          dataUrl: reader.result,
        });
        setMailAlert('');
      }
    };
    reader.readAsDataURL(file);
  };

  const handleSelectDepartment = (selectedDept) => {
    setDept(selectedDept);
    const allowedYears = getYearsForDepartment(selectedDept, course);
    if (className && !allowedYears.includes(className)) {
      setClassName('');
    }
    closeAllDropdowns();
  };

  const handleSelectCourse = (selectedCourse) => {
    setCourse(selectedCourse);
    const allowedYears = getYearsForDepartment(dept, selectedCourse);
    if (className && !allowedYears.includes(className)) {
      setClassName('');
    }
    closeAllDropdowns();
  };

  const handlePickRegisteredStudent = (selectedEmail) => {
    setStudentEmail(selectedEmail);
    const matched = users.find(
      (u) =>
        u.role === 'student' &&
        u.email.toLowerCase() === selectedEmail.toLowerCase()
    );
    if (matched) {
      setName(matched.name);
    }
  };

  const handleAddStudent = (e) => {
    e.preventDefault();
    setFormAlert('');
    setFormSuccess('');

    const isStaffUser = currentUser.role === 'tutor' || currentUser.role === 'admin';
    const cleanName = isStaffUser ? name.trim() : currentUser.name.trim();
    const emailCheck = validateEmailNoCapitals(
      isStaffUser ? studentEmail : currentUser.email
    );
    const cleanRoll = rollNo.trim();
    const cleanDept = dept.trim();
    const cleanClass = className.trim();
    const cleanCourse = course.trim();
    const cleanActivity = activity.trim();

    if (!emailCheck.ok) {
      setFormAlert(emailCheck.error);
      return;
    }

    const cleanEmail = emailCheck.email;

    const isRegisteredStudent = users.some(
      (u) => u.role === 'student' && u.email.toLowerCase() === cleanEmail
    );
    const duplicateRecord = students.some(
      (s) => s.email && s.email.toLowerCase() === cleanEmail
    );
    if (duplicateRecord && !(isStaffUser && isRegisteredStudent)) {
      setFormAlert(
        'This Email ID is already used by a student record. Duplicate Email IDs are not allowed.'
      );
      return;
    }

    const duplicateRoll = students.some(
      (s) => s.rollNo && s.rollNo.trim().toLowerCase() === cleanRoll.toLowerCase()
    );
    if (duplicateRoll) {
      setFormAlert(
        'This Roll Number is already used by another student. Duplicate Roll Numbers are not allowed.'
      );
      return;
    }

    if (!isStaffUser && cleanEmail !== currentUser.email.toLowerCase()) {
      setFormAlert(
        `Wrong Email ID: You must use your own registered Email ID (${currentUser.email}).`
      );
      return;
    }

    if (
      !cleanName ||
      !cleanRoll ||
      !cleanDept ||
      !cleanClass ||
      !cleanCourse ||
      !cleanActivity
    ) {
      setFormAlert(
        'Please fill in Name, Email ID, Roll Number, Department, Class, Course, and Academic Activity.'
      );
      return;
    }

    if (!isStaffUser && !photoData) {
      setFormAlert(
        'Photo Compulsory: Students must upload a photo before submitting.'
      );
      return;
    }

    if (!detailsChecked) {
      setFormAlert(
        'Please check all details and tick the verification box before submitting.'
      );
      return;
    }

    if (formCaptchaInput.trim() !== formCaptcha.answer) {
      setFormAlert(
        'Captcha answer is incorrect. Please check the captcha and try again.'
      );
      refreshFormCaptcha();
      return;
    }

    const newRecord = {
      id: Date.now(),
      name: cleanName,
      email: cleanEmail,
      rollNo: cleanRoll,
      dept: cleanDept,
      className: cleanClass,
      course: cleanCourse,
      activity: cleanActivity,
      status: isStaffUser ? status : 'Pending',
      photo: photoData,
      editRequested: false,
      editAllowed: false,
    };

    setStudents((prev) => [newRecord, ...prev]);
    clearStudentEntryForm(currentUser);
    refreshFormCaptcha();
    setFormSuccess(
      isStaffUser
        ? 'Student record added.'
        : 'Details submitted. Only tutors/admin can edit records.'
    );
  };

  const handleRequestEdit = (id) => {
    setStudents((prev) =>
      prev.map((s) => (s.id === id ? { ...s, editRequested: true } : s))
    );
  };

  const handleAllowEdit = (student) => {
    if (currentUser?.role !== 'tutor' && currentUser?.role !== 'admin') return;

    setStudents((prev) =>
      prev.map((s) =>
        s.id === student.id ? { ...s, editAllowed: true, editRequested: false } : s
      )
    );

    if (student.email) {
      setMailNotices((prev) => [
        {
          id: Date.now(),
          toEmail: student.email.toLowerCase(),
          fromName: currentUser.name,
          subject: 'Edit Permission Granted',
          body: `${currentUser.name} approved edit permission for your study record (${student.rollNo}).`,
          attachment: null,
          time: formatDateTimeNow(),
          seen: false,
        },
        ...prev,
      ]);
    }
  };

  const handleDeleteStudent = (id) => {
    if (currentUser?.role !== 'tutor' && currentUser?.role !== 'admin') return;
    const confirmed = window.confirm(
      'Are you sure you want to delete this student record?'
    );
    if (!confirmed) return;

    setStudents((prev) => prev.filter((s) => s.id !== id));
    if (editingId === id) {
      closeEditDropdowns();
      setEditingId(null);
    }
  };

  const handleStatusChange = (id, newStatus) => {
    if (currentUser?.role !== 'tutor' && currentUser?.role !== 'admin') return;
    if (newStatus !== 'Pending' && newStatus !== 'Completed') return;
    setStudents((prev) =>
      prev.map((s) => (s.id === id ? { ...s, status: newStatus } : s))
    );
  };

  const startEditing = (student) => {
    if (currentUser?.role !== 'tutor' && currentUser?.role !== 'admin') return;
    closeEditDropdowns();
    setEditingId(student.id);
    setEditForm({
      name: student.name,
      email: student.email || '',
      rollNo: student.rollNo,
      dept: student.dept || '',
      className: student.className || '',
      course: student.course,
      activity: student.activity,
      status: student.status === 'Completed' ? 'Completed' : 'Pending',
    });
  };

  const handleSaveEdit = (id) => {
    if (currentUser?.role !== 'tutor' && currentUser?.role !== 'admin') return;
    const emailCheck = validateEmailNoCapitals(editForm.email);
    const cleanRoll = editForm.rollNo.trim();
    if (!emailCheck.ok || !cleanRoll) return;

    const duplicateRoll = students.some(
      (s) =>
        s.id !== id &&
        s.rollNo &&
        s.rollNo.trim().toLowerCase() === cleanRoll.toLowerCase()
    );
    if (duplicateRoll) {
      setFormAlert(
        'This Roll Number is already used by another student. Duplicate Roll Numbers are not allowed.'
      );
      return;
    }

    if (
      !editForm.name.trim() ||
      !editForm.dept.trim() ||
      !editForm.className.trim() ||
      !editForm.course.trim() ||
      !editForm.activity.trim()
    ) {
      return;
    }

    setStudents((prev) =>
      prev.map((s) =>
        s.id === id
          ? {
              ...s,
              name: editForm.name.trim(),
              email: emailCheck.email,
              rollNo: cleanRoll,
              dept: editForm.dept.trim(),
              className: editForm.className.trim(),
              course: editForm.course.trim(),
              activity: editForm.activity.trim(),
              status: editForm.status === 'Completed' ? 'Completed' : 'Pending',
              editAllowed: false,
            }
          : s
      )
    );
    closeEditDropdowns();
    setEditingId(null);
  };

  const handleSendMail = (e) => {
    e.preventDefault();
    setMailAlert('');
    setMailSuccess('');

    const emailCheck = validateEmailNoCapitals(mailRecipientEmail);
    if (!emailCheck.ok) {
      setMailAlert(emailCheck.error);
      return;
    }

    const cleanTo = emailCheck.email;
    const cleanSubject = mailSubject.trim();
    const cleanBody = mailBody.trim();

    if (!cleanSubject || !cleanBody) {
      setMailAlert('Please enter Subject and Message.');
      return;
    }

    if (
      (currentUser.role === 'tutor' || currentUser.role === 'admin') &&
      !isStudyText(`${cleanSubject} ${cleanBody}`)
    ) {
      setMailAlert(
        'Study Mail Only: Please include study words (assignment, lab, exam, subject, course, notes, or project).'
      );
      return;
    }

    setMailNotices((prev) => [
      {
        id: Date.now(),
        toEmail: cleanTo,
        fromName: currentUser.name,
        subject: cleanSubject,
        body: cleanBody,
        attachment: mailAttachment,
        time: formatDateTimeNow(),
        seen: false,
      },
      ...prev,
    ]);

    setMailSuccess(`Study mail delivered in portal to ${cleanTo}.`);
    setMailSubject('');
    setMailBody('');
    setMailAttachment(null);
    setMailFileKey((prev) => prev + 1);
  };

  const handleDeleteMailNotice = (id) => {
    if (currentUser?.role !== 'tutor' && currentUser?.role !== 'admin') return;
    const confirmed = window.confirm('Delete this study mail record?');
    if (!confirmed) return;
    setMailNotices((prev) => prev.filter((n) => n.id !== id));
  };

  const handleSendStudyChat = (e) => {
    e.preventDefault();
    setChatAlert('');

    const text = chatInput.trim();
    if (!text) return;

    if (!isStudyText(text)) {
      setChatAlert(
        'Study Chat Only: Please write about study topics (course, subject, assignment, lab, exam, or project).'
      );
      return;
    }

    setChatMessages((prev) => [
      ...prev,
      {
        id: Date.now(),
        senderId: currentUser.id,
        senderEmail: currentUser.email.toLowerCase(),
        senderName: currentUser.name,
        senderRole: currentUser.role,
        text,
        time: formatDateTimeNow(),
      },
    ]);
    setChatInput('');
  };

  const canManageChatMsg = (msg) => {
    if (!currentUser) return false;
    if (currentUser.role === 'tutor' || currentUser.role === 'admin') return true;
    if (msg.senderId && msg.senderId === currentUser.id) return true;
    if (
      msg.senderEmail &&
      msg.senderEmail.toLowerCase() === currentUser.email.toLowerCase()
    ) {
      return true;
    }
    return false;
  };

  const handleStartEditChat = (msg) => {
    if (!canManageChatMsg(msg)) return;
    setEditingChatId(msg.id);
    setEditingChatText(msg.text);
    setChatAlert('');
  };

  const handleSaveEditChat = (id) => {
    const targetMsg = chatMessages.find((m) => m.id === id);
    if (!targetMsg || !canManageChatMsg(targetMsg)) return;

    const clean = editingChatText.trim();
    if (!clean) return;

    if (!isStudyText(clean)) {
      setChatAlert(
        'Study Chat Only: Edited message must stay focused on study topics.'
      );
      return;
    }

    setChatMessages((prev) =>
      prev.map((m) => (m.id === id ? { ...m, text: clean } : m))
    );
    setEditingChatId(null);
    setEditingChatText('');
  };

  const handleDeleteChat = (id) => {
    const targetMsg = chatMessages.find((m) => m.id === id);
    if (!targetMsg || !canManageChatMsg(targetMsg)) return;

    const confirmed = window.confirm('Delete this study chat message?');
    if (!confirmed) return;

    setChatMessages((prev) => prev.filter((m) => m.id !== id));
    if (editingChatId === id) {
      setEditingChatId(null);
      setEditingChatText('');
    }
  };

  const isAdmin = currentUser?.role === 'admin';
  const isTutor = currentUser?.role === 'tutor';
  const isStaff = isAdmin || isTutor;

  const tutorAccounts = users.filter((u) => u.role === 'tutor');
  const registeredStudentAccounts = users.filter((u) => u.role === 'student');

  const visiblePasswordRequests = isAdmin
    ? passwordRequests
    : isTutor
    ? passwordRequests.filter((r) => r.role === 'student')
    : [];

  const liveChatSuggestions =
    chatInput.trim().length > 0
      ? CHAT_SUGGESTIONS.filter((item) =>
          item.toLowerCase().includes(chatInput.trim().toLowerCase())
        )
      : [];

  const myStudentAlerts =
    !currentUser || isStaff
      ? []
      : mailNotices.filter(
          (n) => n.toEmail.toLowerCase() === currentUser.email.toLowerCase()
        );

  const unseenAlertsCount = myStudentAlerts.filter((n) => !n.seen).length;

  const handleOpenStudentAlert = () => {
    setShowStudentAlertPanel((prev) => !prev);
    if (!isStaff && currentUser) {
      setMailNotices((prev) =>
        prev.map((n) =>
          n.toEmail.toLowerCase() === currentUser.email.toLowerCase()
            ? { ...n, seen: true }
            : n
        )
      );
    }
  };

  const yearOptionsForSelectedDept = getYearsForDepartment(dept, course);
  const courseOptionsForSelectedDept = getCoursesForDepartment(dept);

  const availableDepartments = Array.from(
    new Set([
      ...DEPARTMENT_SUGGESTIONS,
      ...students.map((s) => s.dept).filter(Boolean),
    ])
  );

  const availableYears = CLASS_SUGGESTIONS;

  const visibleStudents = !currentUser
    ? []
    : isStaff
    ? students
        .filter((s) => {
          const q = searchTerm.toLowerCase();
          const matchesSearch =
            s.name.toLowerCase().includes(q) ||
            (s.email && s.email.toLowerCase().includes(q)) ||
            s.rollNo.toLowerCase().includes(q) ||
            (s.dept && s.dept.toLowerCase().includes(q)) ||
            (s.className && s.className.toLowerCase().includes(q)) ||
            s.course.toLowerCase().includes(q) ||
            s.activity.toLowerCase().includes(q);
          const matchesYear =
            yearFilter === 'All' || s.className === yearFilter;
          const matchesDept = deptFilter === 'All' || s.dept === deptFilter;
          const matchesStatus =
            statusFilter === 'All' || s.status === statusFilter;
          return matchesSearch && matchesYear && matchesDept && matchesStatus;
        })
        .sort((a, b) => compareRollNumbers(a.rollNo, b.rollNo))
    : students
        .filter(
          (s) => s.email && s.email.toLowerCase() === currentUser.email.toLowerCase()
        )
        .sort((a, b) => compareRollNumbers(a.rollNo, b.rollNo));

  if (!currentUser) {
    return (
      <div className="login-container">
        <div className="login-card">
          <h1>Student Portal</h1>
          <p className="login-subtitle">
            {authMode === 'login' &&
              'Universal Student Portal - Login with Email ID & Password'}
            {authMode === 'signup' && 'Student Sign Up (Any College)'}
            {authMode === 'forgot' && 'Password Change Request (Student / Tutor)'}
          </p>

          <div className="auth-tabs">
            <button
              type="button"
              className={`auth-tab-btn ${authMode === 'login' ? 'active' : ''}`}
              onClick={() => switchAuthMode('login')}
            >
              Login
            </button>
            <button
              type="button"
              className={`auth-tab-btn ${authMode === 'signup' ? 'active' : ''}`}
              onClick={() => switchAuthMode('signup')}
            >
              Student Sign Up
            </button>
          </div>

          {authMode === 'signup' && (
            <form onSubmit={handleSignUp} className="login-form" noValidate>
              <label>
                Student Name
                <input
                  type="text"
                  placeholder="Enter full name"
                  value={authName}
                  onChange={(e) => setAuthName(e.target.value)}
                  required
                />
              </label>

              <label>
                College / Personal Email ID (lowercase only)
                <input
                  type="email"
                  placeholder="Enter email ID"
                  value={authEmail}
                  onChange={(e) => setAuthEmail(e.target.value)}
                  required
                />
              </label>

              <label>
                Password (letters, numbers &amp; symbol)
                <div className="password-wrapper">
                  <input
                    type={showPassword ? 'text' : 'password'}
                    placeholder="Enter password"
                    value={authPassword}
                    onChange={(e) => setAuthPassword(e.target.value)}
                    required
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    className="toggle-password-btn"
                  >
                    {showPassword ? 'Hide' : 'Show'}
                  </button>
                </div>
              </label>

              <label>
                Captcha: Solve {authCaptcha.question} = ?
                <div className="captcha-row">
                  <input
                    type="text"
                    placeholder="Enter answer"
                    value={authCaptchaInput}
                    onChange={(e) => setAuthCaptchaInput(e.target.value)}
                    required
                  />
                  <button
                    type="button"
                    className="refresh-captcha-btn"
                    onClick={refreshAuthCaptcha}
                  >
                    New
                  </button>
                </div>
              </label>

              {authError && <p className="login-error">{authError}</p>}

              <button type="submit" className="login-btn">
                Create Student Account
              </button>
            </form>
          )}

          {authMode === 'login' && (
            <form onSubmit={handleLogin} className="login-form" noValidate>
              <label>
                Email ID (lowercase only)
                <input
                  type="email"
                  placeholder="Enter Email ID"
                  value={authEmail}
                  onChange={(e) => setAuthEmail(e.target.value)}
                  required
                />
              </label>

              <label>
                Password
                <div className="password-wrapper">
                  <input
                    type={showPassword ? 'text' : 'password'}
                    placeholder="Enter your Password"
                    value={authPassword}
                    onChange={(e) => setAuthPassword(e.target.value)}
                    required
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    className="toggle-password-btn"
                  >
                    {showPassword ? 'Hide' : 'Show'}
                  </button>
                </div>
              </label>

              <label>
                Captcha: Solve {authCaptcha.question} = ?
                <div className="captcha-row">
                  <input
                    type="text"
                    placeholder="Enter answer"
                    value={authCaptchaInput}
                    onChange={(e) => setAuthCaptchaInput(e.target.value)}
                    required
                  />
                  <button
                    type="button"
                    className="refresh-captcha-btn"
                    onClick={refreshAuthCaptcha}
                  >
                    New
                  </button>
                </div>
              </label>

              {authError && <p className="login-error">{authError}</p>}
              {authSuccess && <p className="auth-success">{authSuccess}</p>}

              <button type="submit" className="login-btn">
                Login
              </button>

              <button
                type="button"
                className="link-btn"
                onClick={() => switchAuthMode('forgot')}
              >
                Forgot Password?
              </button>
            </form>
          )}

          {authMode === 'forgot' && (
            <form onSubmit={handleForgotPassword} className="login-form" noValidate>
              <label>
                Registered Email ID (lowercase only)
                <input
                  type="email"
                  placeholder="Enter registered Email ID"
                  value={authEmail}
                  onChange={(e) => setAuthEmail(e.target.value)}
                  required
                />
              </label>

              <label>
                New Password (letters, numbers &amp; symbol)
                <div className="password-wrapper">
                  <input
                    type={showPassword ? 'text' : 'password'}
                    placeholder="Enter new password"
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    required
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    className="toggle-password-btn"
                  >
                    {showPassword ? 'Hide' : 'Show'}
                  </button>
                </div>
              </label>

              {authError && <p className="login-error">{authError}</p>}

              <button type="submit" className="login-btn">
                Send Password Change Request
              </button>

              <button
                type="button"
                className="link-btn"
                onClick={() => switchAuthMode('login')}
              >
                Back to Login
              </button>
            </form>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="portal-container">
      {zoomedPhoto && (
        <div
          className="photo-zoom-overlay"
          onClick={() => setZoomedPhoto(null)}
        >
          <div
            className="photo-zoom-card"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="photo-zoom-header">
              <span>{zoomedPhoto.name}</span>
              <button
                type="button"
                className="close-zoom-btn"
                onClick={() => setZoomedPhoto(null)}
              >
                Close ✕
              </button>
            </div>
            <img
              src={zoomedPhoto.src}
              alt={zoomedPhoto.name}
              className="zoomed-photo-img"
            />
          </div>
        </div>
      )}

      <header className="portal-header header-row">
        <div className="header-brand">
          <h1>Student Portal</h1>
          <p>
            <strong>{currentUser.name}</strong> ({currentUser.email}) -{' '}
            <span className="role-pill">
              {isAdmin ? 'Admin' : isTutor ? 'Tutor' : 'Student'}
            </span>
          </p>
        </div>
        <div className="header-actions">
          {!isStaff && (
            <button
              type="button"
              onClick={handleOpenStudentAlert}
              className={`tutor-live-msg-btn ${
                unseenAlertsCount > 0 ? 'has-new' : ''
              }`}
            >
              Tutor Messages ({myStudentAlerts.length})
              {unseenAlertsCount > 0 ? ` · ${unseenAlertsCount} New` : ''}
            </button>
          )}
          {isAdmin && (
            <button
              type="button"
              onClick={() => {
                setShowAddTutor((prev) => !prev);
                setAdminTutorMsg('');
              }}
              className="settings-btn"
            >
              {showAddTutor ? 'Close Add Tutor' : 'Create New Tutor'}
            </button>
          )}
          <button
            type="button"
            onClick={() => {
              setShowAccountSettings((prev) => !prev);
              setAccountMsg('');
            }}
            className="settings-btn"
          >
            {showAccountSettings ? 'Close Settings' : 'Change ID & Password'}
          </button>
          <button type="button" onClick={handleLogout} className="logout-btn">
            Logout
          </button>
        </div>
      </header>

      <main className="portal-main">
        {isAdmin && showAddTutor && (
          <section className="form-section">
            <h2>Admin: Create New Tutor Account</h2>
            <form
              onSubmit={handleCreateTutorByAdmin}
              className="student-form"
              noValidate
            >
              <input
                type="text"
                placeholder="Tutor Name"
                value={tutorNameInput}
                onChange={(e) => setTutorNameInput(e.target.value)}
                required
              />
              <input
                type="email"
                placeholder="Tutor Email ID (lowercase only)"
                value={tutorEmailInput}
                onChange={(e) => setTutorEmailInput(e.target.value)}
                required
              />
              <input
                type="password"
                placeholder="Tutor Password (letters, numbers, symbol)"
                value={tutorPassInput}
                onChange={(e) => setTutorPassInput(e.target.value)}
                required
              />
              <button type="submit" className="add-btn">
                Create Tutor
              </button>
            </form>
            {adminTutorMsg && <p className="form-feedback">{adminTutorMsg}</p>}
          </section>
        )}

        {isStaff && visiblePasswordRequests.length > 0 && (
          <section className="form-section">
            <h2>
              {isAdmin
                ? `All Password Change Requests (${visiblePasswordRequests.length})`
                : `Student Password Change Requests (${visiblePasswordRequests.length})`}
            </h2>
            <div className="notice-list">
              {visiblePasswordRequests.map((req) => (
                <div key={req.id} className="notice-card">
                  <div className="chat-body-row">
                    <span>
                      <strong>{req.email}</strong> ({req.role}) requested a password change ({req.time})
                    </span>
                    <button
                      type="button"
                      className="approve-btn"
                      onClick={() => handleApprovePasswordReset(req)}
                    >
                      Approve Password Change
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}

        {!isStaff && myStudentAlerts.length > 0 && (
          <div className="student-top-alert">
            <span>
              Real-Time Tutor Message: You have {myStudentAlerts.length} message(s) from your tutor
              {unseenAlertsCount > 0 ? ` (${unseenAlertsCount} unread)` : ''}.
            </span>
            <button
              type="button"
              className="view-alert-btn"
              onClick={handleOpenStudentAlert}
            >
              {showStudentAlertPanel ? 'Hide Tutor Messages' : 'Open Tutor Messages'}
            </button>
          </div>
        )}

        {!isStaff && showStudentAlertPanel && (
          <section className="form-section">
            <h2>Real-Time Tutor Messages</h2>
            {myStudentAlerts.length === 0 ? (
              <p className="empty-message">No messages from tutors yet.</p>
            ) : (
              <div className="notice-list">
                {myStudentAlerts.map((n) => (
                  <div key={n.id} className="notice-card">
                    <div className="chat-meta">
                      <strong>{n.subject}</strong> · From {n.fromName} · {n.time}
                    </div>
                    <p>{n.body}</p>
                    {n.attachment && (
                      <div className="mail-attachment-preview">
                        {n.attachment.type.startsWith('image/') ? (
                          <img
                            src={n.attachment.dataUrl}
                            alt={n.attachment.name}
                            className="preview-img clickable-photo"
                            onClick={() =>
                              setZoomedPhoto({
                                src: n.attachment.dataUrl,
                                name: n.attachment.name,
                              })
                            }
                          />
                        ) : (
                          <a
                            href={n.attachment.dataUrl}
                            download={n.attachment.name}
                            className="chip-btn"
                          >
                            Download {n.attachment.name}
                          </a>
                        )}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </section>
        )}

        {showAccountSettings && (
          <section className="form-section">
            <h2>
              Change {isAdmin ? 'Admin' : isTutor ? 'Tutor' : 'Student'} Email ID &amp; Password
            </h2>
            <form
              onSubmit={handleUpdateAccountCredentials}
              className="student-form"
              noValidate
            >
              <input
                type="email"
                placeholder="New Email ID (lowercase only)"
                value={newAccountEmail}
                onChange={(e) => setNewAccountEmail(e.target.value)}
                required
              />
              <input
                type="password"
                placeholder="New Password (letters, numbers, symbol)"
                value={newAccountPassword}
                onChange={(e) => setNewAccountPassword(e.target.value)}
              />
              <button type="submit" className="add-btn">
                Save Credentials
              </button>
            </form>
            {accountMsg && <p className="form-feedback">{accountMsg}</p>}
          </section>
        )}

        <section className="form-section">
          <h2>
            {isStaff
              ? 'Add Student & Academic Activity'
              : 'Submit Your Details & Photo'}
          </h2>
          <p className="section-note">
            {isStaff
              ? 'Tutors & Admin can add records with Department, Class, and Course, and update Pending/Completed status.'
              : 'Photo is compulsory for students. Fill in your Department, Class, Course, and Academic Activity carefully.'}
          </p>

          <form onSubmit={handleAddStudent} className="student-form" noValidate>
            {isStaff && registeredStudentAccounts.length > 0 && (
              <select
                aria-label="Choose registered student"
                value={studentEmail}
                onChange={(e) => handlePickRegisteredStudent(e.target.value)}
              >
                <option value="">Choose registered student...</option>
                {registeredStudentAccounts.map((u) => (
                  <option key={u.id} value={u.email}>
                    {u.name} ({u.email})
                  </option>
                ))}
              </select>
            )}

            <input
              type="text"
              placeholder="Student Name"
              value={isStaff ? name : currentUser.name}
              onChange={(e) => setName(e.target.value)}
              readOnly={!isStaff}
              required
            />

            <input
              type="email"
              placeholder="Email ID (lowercase only)"
              value={isStaff ? studentEmail : currentUser.email}
              onChange={(e) => setStudentEmail(e.target.value)}
              readOnly={!isStaff}
              required
            />

            <input
              type="text"
              placeholder="Roll Number"
              value={rollNo}
              onChange={(e) => setRollNo(e.target.value)}
              required
            />

            <div className="course-field-wrap">
              <div className="course-input-row">
                <input
                  type="text"
                  placeholder="Department (click arrow)"
                  value={dept}
                  onChange={(e) => setDept(e.target.value)}
                  required
                />
                <button
                  type="button"
                  aria-label="Show department suggestions"
                  className="arrow-toggle-btn"
                  onClick={() => {
                    setShowDeptMenu((prev) => !prev);
                    setShowClassMenu(false);
                    setShowCourseMenu(false);
                    setShowActivityMenu(false);
                  }}
                >
                  {showDeptMenu ? '▲' : '▼'}
                </button>
              </div>

              {showDeptMenu && (
                <div className="course-dropdown-menu" role="menu">
                  {DEPARTMENT_SUGGESTIONS.map((d) => (
                    <button
                      key={d}
                      type="button"
                      className="course-option-btn"
                      onClick={() => handleSelectDepartment(d)}
                    >
                      {d}
                    </button>
                  ))}
                </div>
              )}
            </div>

            <div className="course-field-wrap">
              <div className="course-input-row">
                <input
                  type="text"
                  placeholder="Class / Year (click arrow)"
                  value={className}
                  onChange={(e) => setClassName(e.target.value)}
                  required
                />
                <button
                  type="button"
                  aria-label="Show class suggestions"
                  className="arrow-toggle-btn"
                  onClick={() => {
                    setShowClassMenu((prev) => !prev);
                    setShowDeptMenu(false);
                    setShowCourseMenu(false);
                    setShowActivityMenu(false);
                  }}
                >
                  {showClassMenu ? '▲' : '▼'}
                </button>
              </div>

              {showClassMenu && (
                <div className="course-dropdown-menu" role="menu">
                  {yearOptionsForSelectedDept.map((cls) => (
                    <button
                      key={cls}
                      type="button"
                      className="course-option-btn"
                      onClick={() => {
                        setClassName(cls);
                        closeAllDropdowns();
                      }}
                    >
                      {cls}
                    </button>
                  ))}
                </div>
              )}
            </div>

            <div className="course-field-wrap">
              <div className="course-input-row">
                <input
                  type="text"
                  placeholder="Course (click arrow)"
                  value={course}
                  onChange={(e) => setCourse(e.target.value)}
                  required
                />
                <button
                  type="button"
                  aria-label="Show course suggestions"
                  className="arrow-toggle-btn"
                  onClick={() => {
                    setShowCourseMenu((prev) => !prev);
                    setShowDeptMenu(false);
                    setShowClassMenu(false);
                    setShowActivityMenu(false);
                  }}
                >
                  {showCourseMenu ? '▲' : '▼'}
                </button>
              </div>

              {showCourseMenu && (
                <div className="course-dropdown-menu" role="menu">
                  {courseOptionsForSelectedDept.map((c) => (
                    <button
                      key={c}
                      type="button"
                      className="course-option-btn"
                      onClick={() => handleSelectCourse(c)}
                    >
                      {c}
                    </button>
                  ))}
                </div>
              )}
            </div>

            <div className="course-field-wrap">
              <div className="course-input-row">
                <input
                  type="text"
                  placeholder="Academic Activity (click arrow)"
                  value={activity}
                  onChange={(e) => setActivity(e.target.value)}
                  required
                />
                <button
                  type="button"
                  aria-label="Show academic activity suggestions"
                  className="arrow-toggle-btn"
                  onClick={() => {
                    setShowActivityMenu((prev) => !prev);
                    setShowDeptMenu(false);
                    setShowClassMenu(false);
                    setShowCourseMenu(false);
                  }}
                >
                  {showActivityMenu ? '▲' : '▼'}
                </button>
              </div>

              {showActivityMenu && (
                <div className="course-dropdown-menu" role="menu">
                  {ACTIVITY_SUGGESTIONS.map((act) => (
                    <button
                      key={act}
                      type="button"
                      className="course-option-btn"
                      onClick={() => {
                        setActivity(act);
                        closeAllDropdowns();
                      }}
                    >
                      {act}
                    </button>
                  ))}
                </div>
              )}
            </div>

            <label className="file-input-label">
              {isStaff ? 'Student Photo (Optional)' : 'Student Photo (Compulsory)'}
              <input
                key={fileInputKey}
                type="file"
                accept="image/*"
                onChange={handlePhotoUpload}
              />
            </label>

            {isStaff ? (
              <select value={status} onChange={(e) => setStatus(e.target.value)}>
                <option value="Pending">Pending</option>
                <option value="Completed">Completed</option>
              </select>
            ) : (
              <input type="text" value="Status: Pending" readOnly />
            )}

            <div className="captcha-row">
              <input
                type="text"
                placeholder={`Captcha: ${formCaptcha.question} = ?`}
                value={formCaptchaInput}
                onChange={(e) => setFormCaptchaInput(e.target.value)}
                required
              />
              <button
                type="button"
                className="refresh-captcha-btn"
                onClick={refreshFormCaptcha}
              >
                New
              </button>
            </div>

            <button type="submit" className="add-btn">
              {isStaff ? 'Add Student' : 'Submit Details'}
            </button>
          </form>

          {photoData && (
            <div className="photo-preview-box">
              <img
                src={photoData}
                alt="Preview"
                className="preview-img clickable-photo"
                onClick={() =>
                  setZoomedPhoto({
                    src: photoData,
                    name: (isStaff ? name : currentUser.name) || 'Photo Preview',
                  })
                }
              />
              <button
                type="button"
                className="cancel-btn"
                onClick={() => {
                  setPhotoData('');
                  setFileInputKey((prev) => prev + 1);
                }}
              >
                Remove Photo
              </button>
            </div>
          )}

          <label className="verify-checkbox">
            <input
              type="checkbox"
              checked={detailsChecked}
              onChange={(e) => setDetailsChecked(e.target.checked)}
            />
            <span>I have carefully checked that all details are accurate.</span>
          </label>

          {formAlert && <p className="alert-banner">{formAlert}</p>}
          {formSuccess && <p className="form-feedback">{formSuccess}</p>}
        </section>

        <section className="mail-section">
          <h2>{isStaff ? 'Mail Student (Study Messages Only)' : 'Mail Tutor'}</h2>

          {isStaff && (
            <div className="suggestion-chips">
              <span className="chip-label">Tutor study options:</span>
              {TUTOR_MAIL_TEMPLATES.map((tpl) => (
                <button
                  key={tpl.label}
                  type="button"
                  className="chip-btn"
                  onClick={() => {
                    setMailSubject(tpl.subject);
                    setMailBody(tpl.body);
                  }}
                >
                  {tpl.label}
                </button>
              ))}
            </div>
          )}

          <form onSubmit={handleSendMail} className="mail-form" noValidate>
            {isStaff ? (
              <div className="mail-to-row">
                <input
                  type="email"
                  placeholder="Student Email (lowercase only)"
                  value={mailRecipientEmail}
                  onChange={(e) => setMailRecipientEmail(e.target.value)}
                  required
                />
                {students.length > 0 && (
                  <select
                    value={mailRecipientEmail}
                    onChange={(e) => setMailRecipientEmail(e.target.value)}
                  >
                    <option value="">Choose student option...</option>
                    {students
                      .filter((s) => s.email)
                      .map((s) => (
                        <option key={s.id} value={s.email}>
                          {s.name} ({s.email})
                        </option>
                      ))}
                  </select>
                )}
              </div>
            ) : (
              <select
                value={mailRecipientEmail}
                onChange={(e) => setMailRecipientEmail(e.target.value)}
                required
              >
                <option value="">Select Tutor Email...</option>
                {tutorAccounts.map((t) => (
                  <option key={t.id} value={t.email}>
                    {t.name} ({t.email})
                  </option>
                ))}
              </select>
            )}

            <input
              type="text"
              placeholder={
                isStaff
                  ? 'Study Subject (e.g., Assignment, Lab, Exam)'
                  : 'Subject'
              }
              value={mailSubject}
              onChange={(e) => setMailSubject(e.target.value)}
              required
            />
            <textarea
              rows={3}
              placeholder={
                isStaff
                  ? 'Write a study message to send to the student...'
                  : 'Write your academic message...'
              }
              value={mailBody}
              onChange={(e) => setMailBody(e.target.value)}
              required
            />

            <label className="file-input-label">
              Add File
              <input
                key={mailFileKey}
                type="file"
                onChange={handleMailAttachment}
              />
            </label>

            {mailAttachment && (
              <div className="photo-preview-box">
                {mailAttachment.type.startsWith('image/') ? (
                  <img
                    src={mailAttachment.dataUrl}
                    alt={mailAttachment.name}
                    className="preview-img clickable-photo"
                    onClick={() =>
                      setZoomedPhoto({
                        src: mailAttachment.dataUrl,
                        name: mailAttachment.name,
                      })
                    }
                  />
                ) : (
                  <span>Attached: {mailAttachment.name}</span>
                )}
                <button
                  type="button"
                  className="cancel-btn"
                  onClick={() => {
                    setMailAttachment(null);
                    setMailFileKey((prev) => prev + 1);
                  }}
                >
                  Remove File
                </button>
              </div>
            )}

            <button type="submit" className="add-btn">
              Send Mail
            </button>
          </form>
          {mailAlert && <p className="alert-banner">{mailAlert}</p>}
          {mailSuccess && <p className="auth-success">{mailSuccess}</p>}

          {isStaff && mailNotices.length > 0 && (
            <div className="notice-list">
              {mailNotices.map((n) => (
                <div key={n.id} className="notice-card">
                  <div className="chat-body-row">
                    <div>
                      <div className="chat-meta">
                        <strong>{n.subject}</strong> · To {n.toEmail} · {n.time}
                      </div>
                      <p>{n.body}</p>
                    </div>
                    <button
                      type="button"
                      className="small-delete-btn"
                      onClick={() => handleDeleteMailNotice(n.id)}
                    >
                      Delete
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        <section className="chat-section">
          <h2>Study Chat Box (Study Purposes Only)</h2>
          <p className="section-note">
            Study discussions only. Students can edit/delete only their own messages; tutors/admin can manage any message.
          </p>

          <div className="suggestion-chips">
            <span className="chip-label">
              {isStaff ? 'Tutor study suggestions:' : 'Study suggestions:'}
            </span>
            {CHAT_SUGGESTIONS.map((item) => (
              <button
                key={item}
                type="button"
                className="chip-btn"
                onClick={() => setChatInput(item)}
              >
                {item}
              </button>
            ))}
          </div>

          <div className="chat-box">
            {chatMessages.length === 0 ? (
              <p className="empty-message">No study messages yet.</p>
            ) : (
              chatMessages.map((msg) => {
                const allowEditDelete = canManageChatMsg(msg);

                return (
                  <div key={msg.id} className="chat-msg">
                    <div className="chat-meta">
                      <strong>{msg.senderName}</strong> ({msg.senderRole}) ·{' '}
                      <span>{msg.time}</span>
                    </div>

                    {editingChatId === msg.id && allowEditDelete ? (
                      <div className="chat-edit-row">
                        <input
                          type="text"
                          value={editingChatText}
                          onChange={(e) => setEditingChatText(e.target.value)}
                        />
                        <button
                          type="button"
                          className="save-btn"
                          onClick={() => handleSaveEditChat(msg.id)}
                        >
                          Save
                        </button>
                        <button
                          type="button"
                          className="cancel-btn"
                          onClick={() => setEditingChatId(null)}
                        >
                          Cancel
                        </button>
                      </div>
                    ) : (
                      <div className="chat-body-row">
                        <p>{msg.text}</p>
                        {allowEditDelete && (
                          <div className="chat-item-actions">
                            <button
                              type="button"
                              className="small-edit-btn"
                              onClick={() => handleStartEditChat(msg)}
                            >
                              Edit
                            </button>
                            <button
                              type="button"
                              className="small-delete-btn"
                              onClick={() => handleDeleteChat(msg.id)}
                            >
                              Delete
                            </button>
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                );
              })
            )}
          </div>

          <form onSubmit={handleSendStudyChat} className="chat-form">
            <input
              type="text"
              placeholder="Type letters for study suggestions (assignment, lab, exam, project)..."
              value={chatInput}
              onChange={(e) => setChatInput(e.target.value)}
            />
            <button type="submit" className="add-btn">
              Send Study Note
            </button>
          </form>

          {liveChatSuggestions.length > 0 && (
            <div className="live-suggestion-box">
              <span className="chip-label">Matching suggestions:</span>
              {liveChatSuggestions.map((sug) => (
                <button
                  key={sug}
                  type="button"
                  className="chip-btn"
                  onClick={() => setChatInput(sug)}
                >
                  {sug}
                </button>
              ))}
            </div>
          )}

          {chatAlert && <p className="alert-banner">{chatAlert}</p>}
        </section>

        {isStaff && (
          <div className="controls">
            <input
              type="text"
              placeholder="Search by name, email, roll no, dept, class, course, or activity..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="search-input"
            />
            <select
              aria-label="Filter students by year"
              value={yearFilter}
              onChange={(e) => setYearFilter(e.target.value)}
              className="status-select"
            >
              <option value="All">All Years (1st - Final)</option>
              {availableYears.map((yr) => (
                <option key={yr} value={yr}>
                  {yr}
                </option>
              ))}
            </select>
            <select
              aria-label="Filter students by department"
              value={deptFilter}
              onChange={(e) => setDeptFilter(e.target.value)}
              className="status-select"
            >
              <option value="All">All Departments</option>
              {availableDepartments.map((d) => (
                <option key={d} value={d}>
                  {d}
                </option>
              ))}
            </select>
            <select
              aria-label="Filter students by status"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="status-select"
            >
              <option value="All">All Status</option>
              <option value="Pending">Pending</option>
              <option value="Completed">Completed</option>
            </select>
          </div>
        )}

        <h2>
          {isStaff
            ? `Students (${visibleStudents.length})`
            : `Your Submitted Details (${visibleStudents.length})`}
        </h2>

        {visibleStudents.length === 0 ? (
          <p className="empty-message">No records found.</p>
        ) : (
          <div className="student-list">
            {visibleStudents.map((student) => {
              const displayStatus =
                student.status === 'Completed' ? 'Completed' : 'Pending';

              return (
                <div key={student.id} className="student-card">
                  {isStaff && editingId === student.id ? (
                    <div className="edit-form">
                      <input
                        type="text"
                        value={editForm.name}
                        onChange={(e) =>
                          setEditForm({ ...editForm, name: e.target.value })
                        }
                        placeholder="Student Name"
                      />
                      <input
                        type="email"
                        value={editForm.email}
                        onChange={(e) =>
                          setEditForm({ ...editForm, email: e.target.value })
                        }
                        placeholder="Student Email (lowercase only)"
                      />
                      <input
                        type="text"
                        value={editForm.rollNo}
                        onChange={(e) =>
                          setEditForm({ ...editForm, rollNo: e.target.value })
                        }
                        placeholder="Roll Number"
                      />
                      <div className="course-field-wrap">
                        <div className="course-input-row">
                          <input
                            type="text"
                            value={editForm.dept}
                            onChange={(e) =>
                              setEditForm({ ...editForm, dept: e.target.value })
                            }
                            placeholder="Department (click arrow)"
                          />
                          <button
                            type="button"
                            aria-label="Show department suggestions"
                            className="arrow-toggle-btn"
                            onClick={() => {
                              setShowEditDeptMenu((prev) => !prev);
                              setShowEditClassMenu(false);
                              setShowEditCourseMenu(false);
                              setShowEditActivityMenu(false);
                            }}
                          >
                            {showEditDeptMenu ? '▲' : '▼'}
                          </button>
                        </div>

                        {showEditDeptMenu && (
                          <div className="course-dropdown-menu" role="menu">
                            {DEPARTMENT_SUGGESTIONS.map((d) => (
                              <button
                                key={d}
                                type="button"
                                className="course-option-btn"
                                onClick={() => {
                                  const allowedYears = getYearsForDepartment(
                                    d,
                                    editForm.course
                                  );
                                  setEditForm({
                                    ...editForm,
                                    dept: d,
                                    className:
                                      editForm.className &&
                                      !allowedYears.includes(editForm.className)
                                        ? ''
                                        : editForm.className,
                                  });
                                  closeEditDropdowns();
                                }}
                              >
                                {d}
                              </button>
                            ))}
                          </div>
                        )}
                      </div>

                      <div className="course-field-wrap">
                        <div className="course-input-row">
                          <input
                            type="text"
                            value={editForm.className}
                            onChange={(e) =>
                              setEditForm({
                                ...editForm,
                                className: e.target.value,
                              })
                            }
                            placeholder="Class / Year (click arrow)"
                          />
                          <button
                            type="button"
                            aria-label="Show class suggestions"
                            className="arrow-toggle-btn"
                            onClick={() => {
                              setShowEditClassMenu((prev) => !prev);
                              setShowEditDeptMenu(false);
                              setShowEditCourseMenu(false);
                              setShowEditActivityMenu(false);
                            }}
                          >
                            {showEditClassMenu ? '▲' : '▼'}
                          </button>
                        </div>

                        {showEditClassMenu && (
                          <div className="course-dropdown-menu" role="menu">
                            {getYearsForDepartment(
                              editForm.dept,
                              editForm.course
                            ).map((cls) => (
                              <button
                                key={cls}
                                type="button"
                                className="course-option-btn"
                                onClick={() => {
                                  setEditForm({
                                    ...editForm,
                                    className: cls,
                                  });
                                  closeEditDropdowns();
                                }}
                              >
                                {cls}
                              </button>
                            ))}
                          </div>
                        )}
                      </div>

                      <div className="course-field-wrap">
                        <div className="course-input-row">
                          <input
                            type="text"
                            value={editForm.course}
                            onChange={(e) =>
                              setEditForm({
                                ...editForm,
                                course: e.target.value,
                              })
                            }
                            placeholder="Course (click arrow)"
                          />
                          <button
                            type="button"
                            aria-label="Show course suggestions"
                            className="arrow-toggle-btn"
                            onClick={() => {
                              setShowEditCourseMenu((prev) => !prev);
                              setShowEditDeptMenu(false);
                              setShowEditClassMenu(false);
                              setShowEditActivityMenu(false);
                            }}
                          >
                            {showEditCourseMenu ? '▲' : '▼'}
                          </button>
                        </div>

                        {showEditCourseMenu && (
                          <div className="course-dropdown-menu" role="menu">
                            {getCoursesForDepartment(editForm.dept).map((c) => (
                              <button
                                key={c}
                                type="button"
                                className="course-option-btn"
                                onClick={() => {
                                  const allowedYears = getYearsForDepartment(
                                    editForm.dept,
                                    c
                                  );
                                  setEditForm({
                                    ...editForm,
                                    course: c,
                                    className:
                                      editForm.className &&
                                      !allowedYears.includes(editForm.className)
                                        ? ''
                                        : editForm.className,
                                  });
                                  closeEditDropdowns();
                                }}
                              >
                                {c}
                              </button>
                            ))}
                          </div>
                        )}
                      </div>

                      <div className="course-field-wrap">
                        <div className="course-input-row">
                          <input
                            type="text"
                            value={editForm.activity}
                            onChange={(e) =>
                              setEditForm({
                                ...editForm,
                                activity: e.target.value,
                              })
                            }
                            placeholder="Academic Activity (click arrow)"
                          />
                          <button
                            type="button"
                            aria-label="Show academic activity suggestions"
                            className="arrow-toggle-btn"
                            onClick={() => {
                              setShowEditActivityMenu((prev) => !prev);
                              setShowEditDeptMenu(false);
                              setShowEditClassMenu(false);
                              setShowEditCourseMenu(false);
                            }}
                          >
                            {showEditActivityMenu ? '▲' : '▼'}
                          </button>
                        </div>

                        {showEditActivityMenu && (
                          <div className="course-dropdown-menu" role="menu">
                            {ACTIVITY_SUGGESTIONS.map((act) => (
                              <button
                                key={act}
                                type="button"
                                className="course-option-btn"
                                onClick={() => {
                                  setEditForm({
                                    ...editForm,
                                    activity: act,
                                  });
                                  closeEditDropdowns();
                                }}
                              >
                                {act}
                              </button>
                            ))}
                          </div>
                        )}
                      </div>

                      <select
                        value={editForm.status}
                        onChange={(e) =>
                          setEditForm({ ...editForm, status: e.target.value })
                        }
                      >
                        <option value="Pending">Pending</option>
                        <option value="Completed">Completed</option>
                      </select>
                      <div className="edit-actions">
                        <button
                          type="button"
                          onClick={() => handleSaveEdit(student.id)}
                          className="save-btn"
                        >
                          Save
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            closeEditDropdowns();
                            setEditingId(null);
                          }}
                          className="cancel-btn"
                        >
                          Cancel
                        </button>
                      </div>
                    </div>
                  ) : (
                    <>
                      <div className="card-top">
                        {student.photo ? (
                          <img
                            src={student.photo}
                            alt={student.name}
                            className="student-avatar clickable-photo"
                            title="Click to zoom photo"
                            onClick={() =>
                              setZoomedPhoto({
                                src: student.photo,
                                name: student.name,
                              })
                            }
                          />
                        ) : (
                          <div className="avatar-placeholder">
                            {student.name.charAt(0).toUpperCase()}
                          </div>
                        )}
                        <div className="card-header">
                          <h3>{student.name}</h3>
                          <span className="roll-badge">{student.rollNo}</span>
                        </div>
                      </div>

                      {student.email && (
                        <p>
                          <strong>Email:</strong> {student.email}
                        </p>
                      )}
                      {student.dept && (
                        <p>
                          <strong>Department:</strong> {student.dept}
                        </p>
                      )}
                      {student.className && (
                        <p>
                          <strong>Class:</strong> {student.className}
                        </p>
                      )}
                      <p>
                        <strong>Course:</strong> {student.course}
                      </p>
                      <p>
                        <strong>Activity:</strong> {student.activity}
                      </p>

                      {student.editRequested && (
                        <p className="request-tag">Edit permission requested</p>
                      )}
                      {student.editAllowed && (
                        <p className="allowed-tag">Tutor allowed edit</p>
                      )}

                      <div className="status-row">
                        <span
                          className={`status-badge ${displayStatus
                            .toLowerCase()
                            .replace(' ', '-')}`}
                        >
                          {displayStatus}
                        </span>

                        {isStaff && (
                          <select
                            aria-label={`Change status for ${student.name}`}
                            value={displayStatus}
                            onChange={(e) =>
                              handleStatusChange(student.id, e.target.value)
                            }
                            className="card-status-select"
                          >
                            <option value="Pending">Pending</option>
                            <option value="Completed">Completed</option>
                          </select>
                        )}
                      </div>

                      {!isStaff && (
                        <button
                          type="button"
                          disabled={student.editRequested}
                          onClick={() => handleRequestEdit(student.id)}
                          className="request-edit-btn"
                        >
                          {student.editRequested
                            ? 'Edit Request Sent'
                            : 'Ask Tutor to Allow Edit'}
                        </button>
                      )}

                      {isStaff && (
                        <div className="card-actions">
                          {student.editRequested && (
                            <button
                              type="button"
                              onClick={() => handleAllowEdit(student)}
                              className="approve-btn"
                            >
                              Allow Edit
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => startEditing(student)}
                            className="edit-btn"
                          >
                            Edit
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setMailRecipientEmail(student.email || '');
                              setMailSubject(`Assignment Update: ${student.activity}`);
                              setMailAlert('');
                              setMailSuccess(
                                `Selected ${student.name} (${
                                  student.email || 'no email'
                                }).`
                              );
                              document
                                .querySelector('.mail-section')
                                ?.scrollIntoView({ behavior: 'smooth' });
                            }}
                            className="mail-btn"
                          >
                            Mail Student
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteStudent(student.id)}
                            className="delete-btn"
                          >
                            Delete
                          </button>
                        </div>
                      )}
                    </>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </main>
    </div>
  );
}

export default App;