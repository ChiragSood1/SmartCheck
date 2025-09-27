// Mock data for the Smart Curriculum application
// This structure matches the Supabase schema for easy replacement later

export interface Student {
  id: string;
  name: string;
  email: string;
  enrollment_id: string;
  department: string;
  year: number;
  semester: number;
  phone?: string;
  address?: string;
}

export interface Teacher {
  id: string;
  name: string;
  email: string;
  employee_id: string;
  department: string;
  phone?: string;
  subjects: string[];
}

export interface Course {
  id: string;
  name: string;
  code: string;
  department: string;
  semester: number;
  credits: number;
  teacher_id: string;
  teacher_name: string;
}

export interface Attendance {
  id: string;
  student_id: string;
  course_id: string;
  date: string;
  status: 'present' | 'absent' | 'late';
  marked_at: string;
  latitude?: number;
  longitude?: number;
}

export interface Assignment {
  id: string;
  title: string;
  description: string;
  course_id: string;
  course_name: string;
  teacher_id: string;
  due_date: string;
  max_marks: number;
  status: 'pending' | 'submitted' | 'graded';
  submission_date?: string;
  marks_obtained?: number;
  feedback?: string;
}

export interface Timetable {
  id: string;
  course_id: string;
  course_name: string;
  course_code: string;
  teacher_name: string;
  day: string;
  start_time: string;
  end_time: string;
  room: string;
  semester: number;
}

export interface Notification {
  id: string;
  title: string;
  message: string;
  type: 'info' | 'warning' | 'success' | 'error';
  created_at: string;
  read: boolean;
  user_id?: string;
  role?: 'student' | 'teacher' | 'admin';
}

// Mock Students Data
export const mockStudents: Student[] = [
  {
    id: "1",
    name: "Riya Sharma",
    email: "riya.sharma@college.edu",
    enrollment_id: "CS2021001",
    department: "Computer Science",
    year: 3,
    semester: 5,
    phone: "+91 9876543210",
    address: "Delhi, India"
  },
  {
    id: "2",
    name: "Arjun Patel",
    email: "arjun.patel@college.edu",
    enrollment_id: "CS2021002",
    department: "Computer Science",
    year: 3,
    semester: 5
  },
  {
    id: "3",
    name: "Priya Singh",
    email: "priya.singh@college.edu",
    enrollment_id: "CS2021003",
    department: "Computer Science",
    year: 3,
    semester: 5
  },
  {
    id: "4",
    name: "Rahul Kumar",
    email: "rahul.kumar@college.edu",
    enrollment_id: "EC2021001",
    department: "Electronics",
    year: 2,
    semester: 3
  }
];

// Mock Teachers Data
export const mockTeachers: Teacher[] = [
  {
    id: "1",
    name: "Dr. Rajesh Kumar",
    email: "rajesh.kumar@college.edu",
    employee_id: "EMP001",
    department: "Computer Science",
    phone: "+91 9876543200",
    subjects: ["Data Structures", "Algorithms", "Software Engineering"]
  },
  {
    id: "2",
    name: "Prof. Meera Gupta",
    email: "meera.gupta@college.edu",
    employee_id: "EMP002",
    department: "Computer Science",
    subjects: ["Database Systems", "Web Development"]
  },
  {
    id: "3",
    name: "Dr. Sanjay Verma",
    email: "sanjay.verma@college.edu",
    employee_id: "EMP003",
    department: "Electronics",
    subjects: ["Digital Circuits", "Microprocessors"]
  }
];

// Mock Courses Data
export const mockCourses: Course[] = [
  {
    id: "1",
    name: "Data Structures and Algorithms",
    code: "CS101",
    department: "Computer Science",
    semester: 5,
    credits: 4,
    teacher_id: "1",
    teacher_name: "Dr. Rajesh Kumar"
  },
  {
    id: "2",
    name: "Database Management Systems",
    code: "CS201",
    department: "Computer Science",
    semester: 5,
    credits: 3,
    teacher_id: "2",
    teacher_name: "Prof. Meera Gupta"
  },
  {
    id: "3",
    name: "Software Engineering",
    code: "CS301",
    department: "Computer Science",
    semester: 5,
    credits: 3,
    teacher_id: "1",
    teacher_name: "Dr. Rajesh Kumar"
  },
  {
    id: "4",
    name: "Web Development",
    code: "CS401",
    department: "Computer Science",
    semester: 5,
    credits: 3,
    teacher_id: "2",
    teacher_name: "Prof. Meera Gupta"
  }
];

// Mock Attendance Data
export const mockAttendance: Attendance[] = [
  {
    id: "1",
    student_id: "1",
    course_id: "1",
    date: "2024-01-15",
    status: "present",
    marked_at: "2024-01-15T09:32:00Z"
  },
  {
    id: "2",
    student_id: "1",
    course_id: "2",
    date: "2024-01-15",
    status: "present", 
    marked_at: "2024-01-15T11:05:00Z"
  },
  {
    id: "3",
    student_id: "1",
    course_id: "3",
    date: "2024-01-14",
    status: "absent",
    marked_at: "2024-01-14T14:00:00Z"
  },
  {
    id: "4",
    student_id: "2",
    course_id: "1",
    date: "2024-01-15",
    status: "late",
    marked_at: "2024-01-15T09:45:00Z"
  }
];

// Mock Assignments Data
export const mockAssignments: Assignment[] = [
  {
    id: "1",
    title: "Binary Search Tree Implementation",
    description: "Implement a complete BST with insertion, deletion, and traversal methods",
    course_id: "1",
    course_name: "Data Structures and Algorithms",
    teacher_id: "1",
    due_date: "2024-01-20",
    max_marks: 100,
    status: "pending"
  },
  {
    id: "2",
    title: "Database Design Project",
    description: "Design a complete database schema for a library management system",
    course_id: "2",
    course_name: "Database Management Systems",
    teacher_id: "2",
    due_date: "2024-01-18",
    max_marks: 80,
    status: "pending"
  },
  {
    id: "3",
    title: "React Todo Application",
    description: "Build a full-stack todo application with CRUD operations",
    course_id: "4",
    course_name: "Web Development",
    teacher_id: "2",
    due_date: "2024-01-25",
    max_marks: 120,
    status: "pending"
  },
  {
    id: "4",
    title: "Sorting Algorithms Analysis",
    description: "Compare time complexity of different sorting algorithms",
    course_id: "1",
    course_name: "Data Structures and Algorithms",
    teacher_id: "1",
    due_date: "2024-01-10",
    max_marks: 60,
    status: "graded",
    submission_date: "2024-01-09",
    marks_obtained: 55,
    feedback: "Good analysis but could improve on implementation efficiency"
  }
];

// Mock Timetable Data
export const mockTimetable: Timetable[] = [
  {
    id: "1",
    course_id: "1",
    course_name: "Data Structures and Algorithms",
    course_code: "CS101",
    teacher_name: "Dr. Rajesh Kumar",
    day: "Monday",
    start_time: "09:30",
    end_time: "10:30",
    room: "A-204",
    semester: 5
  },
  {
    id: "2",
    course_id: "1",
    course_name: "Data Structures and Algorithms", 
    course_code: "CS101",
    teacher_name: "Dr. Rajesh Kumar",
    day: "Wednesday",
    start_time: "09:30",
    end_time: "10:30",
    room: "A-204",
    semester: 5
  },
  {
    id: "3",
    course_id: "2",
    course_name: "Database Management Systems",
    course_code: "CS201",
    teacher_name: "Prof. Meera Gupta",
    day: "Tuesday",
    start_time: "11:30",
    end_time: "12:30",
    room: "B-101",
    semester: 5
  },
  {
    id: "4",
    course_id: "3",
    course_name: "Software Engineering",
    course_code: "CS301",
    teacher_name: "Dr. Rajesh Kumar",
    day: "Thursday",
    start_time: "14:00",
    end_time: "15:00",
    room: "C-205",
    semester: 5
  },
  {
    id: "5",
    course_id: "4",
    course_name: "Web Development",
    course_code: "CS401",
    teacher_name: "Prof. Meera Gupta",
    day: "Friday",
    start_time: "10:30",
    end_time: "11:30",
    room: "Lab-1",
    semester: 5
  }
];

// Mock Notifications Data
export const mockNotifications: Notification[] = [
  {
    id: "1",
    title: "New Assignment Posted",
    message: "Binary Search Tree Implementation assignment has been posted for CS101",
    type: "info",
    created_at: "2024-01-15T10:30:00Z",
    read: false,
    role: "student"
  },
  {
    id: "2",
    title: "Assignment Due Soon",
    message: "Database Design Project is due in 3 days",
    type: "warning",
    created_at: "2024-01-15T08:00:00Z",
    read: false,
    role: "student"
  },
  {
    id: "3",
    title: "Attendance Marked",
    message: "Your attendance has been marked for CS101 - Data Structures",
    type: "success",
    created_at: "2024-01-15T09:32:00Z",
    read: true,
    role: "student"
  },
  {
    id: "4",
    title: "Low Attendance Alert", 
    message: "CS301 class attendance has dropped below 75%",
    type: "warning",
    created_at: "2024-01-15T12:00:00Z",
    read: false,
    role: "admin"
  }
];

// Helper functions to simulate API calls
export const getStudentById = (id: string) => mockStudents.find(s => s.id === id);
export const getTeacherById = (id: string) => mockTeachers.find(t => t.id === id);
export const getCourseById = (id: string) => mockCourses.find(c => c.id === id);

export const getStudentAttendance = (studentId: string) => 
  mockAttendance.filter(a => a.student_id === studentId);

export const getStudentAssignments = (studentId: string) => 
  mockAssignments.filter(a => {
    // Get courses for the student's semester
    const studentCourses = mockCourses.filter(c => c.semester === 5); // Assuming student is in semester 5
    return studentCourses.some(course => course.id === a.course_id);
  });

export const getTeacherCourses = (teacherId: string) =>
  mockCourses.filter(c => c.teacher_id === teacherId);

export const getStudentTimetable = (semester: number) =>
  mockTimetable.filter(t => t.semester === semester);

export const getCourseAttendance = (courseId: string) =>
  mockAttendance.filter(a => a.course_id === courseId);

export const getNotificationsByRole = (role: 'student' | 'teacher' | 'admin') =>
  mockNotifications.filter(n => !n.role || n.role === role);

// Statistics functions
export const calculateAttendancePercentage = (studentId: string) => {
  const attendance = getStudentAttendance(studentId);
  if (attendance.length === 0) return 0;
  
  const presentCount = attendance.filter(a => a.status === 'present').length;
  return Math.round((presentCount / attendance.length) * 100);
};

export const getOverallInstitutionStats = () => {
  const totalStudents = mockStudents.length;
  const totalTeachers = mockTeachers.length;
  const totalCourses = mockCourses.length;
  
  // Calculate overall attendance percentage
  const totalAttendanceRecords = mockAttendance.length;
  const totalPresent = mockAttendance.filter(a => a.status === 'present').length;
  const overallAttendance = Math.round((totalPresent / totalAttendanceRecords) * 100);
  
  return {
    totalStudents,
    totalTeachers,
    totalCourses,
    overallAttendance,
    activeClasses: 156 // Mock value
  };
};