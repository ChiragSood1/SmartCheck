import { db, functions } from '@/integrations/firebase/client';
import {
  collection,
  query,
  where,
  orderBy,
  getDocs,
  doc,
  getDoc,
  addDoc,
} from 'firebase/firestore';
import { httpsCallable } from 'firebase/functions';

// Mock support
const USE_MOCK = (import.meta as any).env?.VITE_USE_MOCK === 'true';

// Student data service functions
export const getStudentAttendance = async (studentId: string) => {
  try {
    if (USE_MOCK) {
      const { MOCK_ATTENDANCE, delay } = await import('@/mocks/data');
      // Always bind mock data to the currently signed-in user so the dashboard populates
      const sid = studentId || 'mock-student-uid';
      return delay(MOCK_ATTENDANCE.map(r => ({ ...r, student_id: sid })));
    }
    const q = query(
      collection(db, 'attendance'),
      where('student_id', '==', studentId),
      orderBy('date', 'desc')
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...d.data() }));
  } catch (error) {
    console.error('Error fetching attendance:', error);
    return [];
  }
};

export const getStudentAssignments = async (studentId: string) => {
  try {
    if (USE_MOCK) {
      const { MOCK_ASSIGNMENTS, delay } = await import('@/mocks/data');
      const sid = studentId || 'mock-student-uid';
      return delay(MOCK_ASSIGNMENTS.map(r => ({ ...r, student_id: sid })));
    }
    const q = query(
      collection(db, 'assignments'),
      where('student_id', '==', studentId),
      orderBy('due_date', 'desc')
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...d.data() }));
  } catch (error) {
    console.error('Error fetching assignments:', error);
    return [];
  }
};

export const getStudentTimetable = async (studentId: string) => {
  try {
    if (USE_MOCK) {
      const { MOCK_TIMETABLE, delay } = await import('@/mocks/data');
      const sid = studentId || 'mock-student-uid';
      return delay(MOCK_TIMETABLE.map(r => ({ ...r, student_id: sid })));
    }
    const q = query(
      collection(db, 'timetable'),
      where('student_id', '==', studentId),
      orderBy('day', 'asc')
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...d.data() }));
  } catch (error) {
    console.error('Error fetching timetable:', error);
    return [];
  }
};

export const getStudentProfile = async (studentId: string) => {
  try {
    if (USE_MOCK) {
      const { MOCK_STUDENT_PROFILE, delay, MOCK_STUDENT_ID } = await import('@/mocks/data');
      // If a specific id is provided and it doesn't match our mock id, still return mock for convenience in dev
      return delay({ ...(MOCK_STUDENT_PROFILE as any), id: studentId || MOCK_STUDENT_ID });
    }
    const ref = doc(db, 'students', studentId);
    const snap = await getDoc(ref);
    return snap.exists() ? ({ id: snap.id, ...snap.data() } as any) : null;
  } catch (error) {
    console.error('Error fetching student profile:', error);
    return null;
  }
};

// Teacher data service functions
export const getTeacherClasses = async (teacherId: string) => {
  try {
    const q = query(collection(db, 'classes'), where('teacher_id', '==', teacherId));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...d.data() }));
  } catch (error) {
    console.error('Error fetching teacher classes:', error);
    return [];
  }
};

export const getAllStudents = async () => {
  try {
    const q = query(collection(db, 'students'), orderBy('name', 'asc'));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...d.data() }));
  } catch (error) {
    console.error('Error fetching students:', error);
    return [];
  }
};

// Mark attendance function
export const markAttendance = async (
  studentId: string,
  classId: string,
  location: { lat: number; lng: number; accuracy: number }
) => {
  try {
    await addDoc(collection(db, 'attendance'), {
      student_id: studentId,
      class_id: classId,
      date: new Date().toISOString().split('T')[0],
      status: 'Present',
      timestamp: new Date().toISOString(),
      method: 'QR Code',
      gps_lat: location.lat,
      gps_long: location.lng,
      remarks: `Marked via QR scan with GPS accuracy: ±${location.accuracy}m`,
    });

    return { success: true };
  } catch (error) {
    console.error('Error marking attendance:', error);
    return { success: false, error } as const;
  }
};

// Local AI responses for common queries
const getLocalAIResponse = (message: string, context: any): string => {
  const lowerMessage = message.toLowerCase();
  
  if (lowerMessage.includes('study') || lowerMessage.includes('tips')) {
    return `Here are some personalized study tips based on your profile:\n\n• Break your study sessions into 25-minute focused blocks\n• Review material within 24 hours of learning\n• Create visual aids and mind maps for complex topics\n• Practice active recall instead of just re-reading\n• Form study groups with classmates\n\nBased on your context: ${context}, I recommend focusing on your weaker subjects first!`;
  }
  
  if (lowerMessage.includes('motivation') || lowerMessage.includes('help')) {
    return `I understand that studying can be challenging! Here's some motivation:\n\n🎆 Remember your goals and why you started\n💪 Every small step counts towards your success\n🌱 Growth happens outside your comfort zone\n🌟 You're capable of more than you think\n\nYou've got this! Keep pushing forward, and don't hesitate to ask for help when needed.`;
  }
  
  if (lowerMessage.includes('time') || lowerMessage.includes('manage') || lowerMessage.includes('schedule')) {
    return `Effective time management strategies:\n\n🕰️ Use the Pomodoro Technique (25 min work, 5 min break)\n📅 Plan your week every Sunday\n⭐ Prioritize tasks using the Eisenhower Matrix\n🎯 Set SMART goals (Specific, Measurable, Achievable, Relevant, Time-bound)\n📱 Use apps to block distracting websites during study time\n\nRemember: It's not about having time, it's about making time!`;
  }
  
  if (lowerMessage.includes('exam') || lowerMessage.includes('test') || lowerMessage.includes('preparation')) {
    return `Exam preparation strategies:\n\n📝 Create a study timeline working backwards from exam date\n📁 Organize notes and materials early\n🧠 Use spaced repetition for better retention\n📊 Practice with past papers and mock tests\n😴 Get adequate sleep - your brain consolidates memory during rest\n🍎 Eat brain-healthy foods and stay hydrated\n\nYou're more prepared than you think! Trust your preparation and stay confident.`;
  }
  
  // Default responses based on context
  if (context && context.includes('Attendance:')) {
    const attendanceMatch = context.match(/Attendance: (\d+)%/);
    const attendance = attendanceMatch ? parseInt(attendanceMatch[1]) : 0;
    
    if (attendance >= 85) {
      return `Great job maintaining ${attendance}% attendance! 🎆\n\nKeep up this excellent habit. Your consistent presence in class is setting you up for academic success. Consider helping classmates who might be struggling with attendance.`;
    } else if (attendance >= 75) {
      return `Your attendance is at ${attendance}%. 📊\n\nThis is decent, but there's room for improvement! Try to:\n• Set multiple alarms to avoid oversleeping\n• Prepare everything the night before\n• Find an accountability partner\n• Remember that attendance often correlates with better grades`;
    } else {
      return `Your attendance is at ${attendance}%, which needs immediate attention. ⚠️\n\nLet's create an action plan:\n• Identify what's causing missed classes\n• Speak with your teachers about catching up\n• Set a goal to attend every class this week\n• Consider if there are any underlying issues we can address\n\nYour education is important - let's get back on track!`;
    }
  }
  
  // Default friendly response
  return `Hi there! 😊 I'm your AI study assistant. I can help you with:\n\n• Study tips and techniques\n• Time management strategies\n• Exam preparation advice\n• Motivation and encouragement\n• Academic planning\n\nWhat would you like to know more about? Feel free to ask me anything related to your studies!`;
};

// AI Query function (Firebase callable with local fallback)
export const queryAI = async (message: string, context: any) => {
  try {
    const chatAssistant = httpsCallable(functions, 'chatAssistant');
    const res: any = await chatAssistant({ message, context });
    return res?.data?.response || getLocalAIResponse(message, context);
  } catch (error) {
    console.error('Error querying AI, falling back to local responses:', error);
    // Return local AI response as fallback
    return getLocalAIResponse(message, context);
  }
};
