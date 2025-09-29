// Lightweight mock data for local development
// Toggle with VITE_USE_MOCK=true in .env

export const MOCK_STUDENT_ID = "mock-student-uid";

// Attendance records
// Fields used by UI: id, class_id, date (ISO yyyy-mm-dd), status, timestamp
export const MOCK_ATTENDANCE = [
  { id: "a1", student_id: MOCK_STUDENT_ID, class_id: "CS101", date: "2025-09-15", status: "Present", timestamp: "2025-09-15T09:05:00Z" },
  { id: "a2", student_id: MOCK_STUDENT_ID, class_id: "CS101", date: "2025-09-17", status: "Late",    timestamp: "2025-09-17T09:12:00Z" },
  { id: "a3", student_id: MOCK_STUDENT_ID, class_id: "MA201", date: "2025-09-16", status: "Present", timestamp: "2025-09-16T11:00:00Z" },
  { id: "a4", student_id: MOCK_STUDENT_ID, class_id: "PH105", date: "2025-09-18", status: "Absent",  timestamp: "2025-09-18T08:59:00Z" },
  { id: "a5", student_id: MOCK_STUDENT_ID, class_id: "CS101", date: "2025-09-20", status: "Present", timestamp: "2025-09-20T09:01:00Z" },
];

// Assignments
// Fields used by UI/chatbot: title, due_date, status, marks_obtained, max_marks
export const MOCK_ASSIGNMENTS = [
  { id: "as1", student_id: MOCK_STUDENT_ID, title: "DSA Homework 1", due_date: "2025-10-01", status: "Pending",  marks_obtained: null, max_marks: 10 },
  { id: "as2", student_id: MOCK_STUDENT_ID, title: "Calculus Quiz #2", due_date: "2025-09-22", status: "Submitted", marks_obtained: 8,    max_marks: 10 },
  { id: "as3", student_id: MOCK_STUDENT_ID, title: "Physics Lab Report", due_date: "2025-09-25", status: "Pending",  marks_obtained: null, max_marks: 20 },
];

// Timetable
// Fields used by UI/chatbot: day (Mon/Tue short), start_time (HH:MM), end_time, subject_name, room_no, course_code
export const MOCK_TIMETABLE = [
  { id: "t1", student_id: MOCK_STUDENT_ID, day: "Mon", start_time: "09:00", end_time: "10:00", subject_name: "Data Structures", room_no: "B-204", course_code: "CS101" },
  { id: "t2", student_id: MOCK_STUDENT_ID, day: "Tue", start_time: "11:00", end_time: "12:00", subject_name: "Calculus II",     room_no: "A-102", course_code: "MA201" },
  { id: "t3", student_id: MOCK_STUDENT_ID, day: "Wed", start_time: "09:00", end_time: "10:00", subject_name: "Physics",          room_no: "C-307", course_code: "PH105" },
  { id: "t4", student_id: MOCK_STUDENT_ID, day: "Thu", start_time: "14:00", end_time: "15:00", subject_name: "Data Structures", room_no: "B-204", course_code: "CS101" },
  { id: "t5", student_id: MOCK_STUDENT_ID, day: "Fri", start_time: "10:00", end_time: "11:00", subject_name: "Calculus II",     room_no: "A-102", course_code: "MA201" },
];

export const MOCK_STUDENT_PROFILE = {
  id: MOCK_STUDENT_ID,
  name: "Chirag Sood",
  program: "B.Tech CSE",
  email: "chirag.student@mru.edu.in",
};

export function delay<T>(value: T, ms = 250): Promise<T> {
  return new Promise((resolve) => setTimeout(() => resolve(value), ms));
}
