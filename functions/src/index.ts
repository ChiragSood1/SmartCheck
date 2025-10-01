import * as functions from 'firebase-functions';
import * as admin from 'firebase-admin';
import * as crypto from 'crypto';
import { OpenAI } from 'openai';

admin.initializeApp();
const db = admin.firestore();

async function getUserRole(uid: string): Promise<string | null> {
  const snap = await db.collection('profiles').doc(uid).get();
  return (snap.exists ? (snap.data()?.role as string | undefined) ?? null : null);
}

// Helper: normalize possible URL field variants
function extractPhotoUrl(data: admin.firestore.DocumentData | undefined): string | null {
  if (!data) return null;
  const preferred = ['photoUrl', 'photourl', 'photo_url', 'url', 'imageUrl', 'imageurl', 'supabaseUrl', 'supabaseurl'];
  for (const k of preferred) {
    const v = data[k];
    if (typeof v === 'string' && v.trim()) return v.trim();
  }
  for (const [k, v] of Object.entries(data)) {
    if (typeof v !== 'string') continue;
    const lc = k.toLowerCase();
    if (['photourl','photo_url','photo','url','imageurl','image_url','image','supabaseurl','supabase_url'].includes(lc)) {
      const s = v.trim();
      if (s) return s;
    }
  }
  return null;
}

// Callable: getStudentPhotoUrl (uses admin privileges to bypass client-side rule issues)
export const getStudentPhotoUrl = functions.https.onCall(async (data, context) => {
  if (!context.auth) throw new functions.https.HttpsError('unauthenticated', 'Sign in');
  const studentId = (data?.studentId as string | undefined) || context.auth.uid;
  const studentName = (data?.studentName as string | undefined) || null;

  const collections = ['student-photos', 'students', 'student photos', 'studetn photos', 'student_photos'];

  for (const col of collections) {
    // 1) ID match
    const byId = await db.collection(col).doc(studentId).get();
    if (byId.exists) {
      const url = extractPhotoUrl(byId.data());
      if (url) return { url, collection: col, path: `${col}/${byId.id}`, via: 'id' };
    }

    // 2) uid/studentId/userId/id field match
    const idFields = ['uid', 'studentId', 'userId', 'id'];
    for (const f of idFields) {
      const qs = await db.collection(col).where(f, '==', studentId).limit(1).get();
      if (!qs.empty) {
        const docSnap = qs.docs[0];
        const url = extractPhotoUrl(docSnap.data());
        if (url) return { url, collection: col, path: `${col}/${docSnap.id}`, via: `field:${f}` };
      }
    }

    // 3) name-based fallback if provided
    if (studentName) {
      const nameFields = ['name', 'Name', 'fullName', 'displayName'];
      for (const nf of nameFields) {
        const qs = await db.collection(col).where(nf, '==', studentName).limit(1).get();
        if (!qs.empty) {
          const docSnap = qs.docs[0];
          const url = extractPhotoUrl(docSnap.data());
          if (url) return { url, collection: col, path: `${col}/${docSnap.id}`, via: `name:${nf}` };
        }
      }
    }
  }

  throw new functions.https.HttpsError('not-found', 'Reference photo URL not found for this user in any supported collection');
});

export const createClassSession = functions.https.onCall(async (data, context) => {
  if (!context.auth) throw new functions.https.HttpsError('unauthenticated', 'Sign in');
  const { classId, durationMinutes = 10, teacherLat, teacherLng, teacherRadiusMeters = 25 } = data as { classId: string; durationMinutes?: number; teacherLat?: number; teacherLng?: number; teacherRadiusMeters?: number };

  // Verify teacher owns class OR user is admin
  const role = await getUserRole(context.auth.uid);
  const classSnap = await db.collection('classes').doc(classId).get();
  if (!classSnap.exists) throw new functions.https.HttpsError('not-found', 'Class not found');
  const classData = classSnap.data() as any;
  const teacherUid = classData?.teacherUid as string | undefined;
  if (!(role === 'admin' || (teacherUid && teacherUid === context.auth.uid))) {
    throw new functions.https.HttpsError('permission-denied', 'Not authorized to start session');
  }

  const sessionRef = db.collection('classes').doc(classId).collection('sessions').doc();
  const nonce = crypto.randomBytes(8).toString('hex');
  const exp = Date.now() + durationMinutes * 60_000;
  const payload = { classId, sessionId: sessionRef.id, exp, nonce };

  const secret = process.env.QR_SECRET;
  if (!secret) throw new Error('QR_SECRET not set');
  const signature = crypto.createHmac('sha256', String(secret))
    .update(JSON.stringify(payload))
    .digest('hex');

  await sessionRef.set({
    ...payload,
    active: true,
    qrTokenHash: signature,
    createdAt: admin.firestore.FieldValue.serverTimestamp(),
    // Optional teacher location for precise proximity checks
    teacherLat: typeof teacherLat === 'number' ? teacherLat : admin.firestore.FieldValue.delete(),
    teacherLng: typeof teacherLng === 'number' ? teacherLng : admin.firestore.FieldValue.delete(),
    teacherRadiusMeters: typeof teacherLat === 'number' && typeof teacherLng === 'number' ? teacherRadiusMeters : admin.firestore.FieldValue.delete(),
  });

  return { token: { ...payload, signature } };
});

export const verifyAttendance = functions.https.onCall(async (data, context) => {
  if (!context.auth) throw new functions.https.HttpsError('unauthenticated', 'Sign in');
  const uid = context.auth.uid;
  const role = await getUserRole(uid);
  if (role && role !== 'student' && role !== 'admin') {
    throw new functions.https.HttpsError('permission-denied', 'Only students/admin can mark attendance');
  }
  const { token, embedding, location } = data as {
    token: { classId: string; sessionId: string; exp: number; nonce: string; signature: string };
    embedding: number[];
    location: { lat: number; lng: number; accuracy: number };
  };

  const secret = process.env.QR_SECRET;
  if (!secret) throw new Error('QR_SECRET not set');

  const { classId, sessionId, exp, nonce, signature } = token;
  const payload = { classId, sessionId, exp, nonce };
  const expectedSig = crypto.createHmac('sha256', String(secret))
    .update(JSON.stringify(payload)).digest('hex');
  if (expectedSig !== signature) throw new functions.https.HttpsError('permission-denied', 'Invalid QR');
  if (Date.now() > exp) throw new functions.https.HttpsError('deadline-exceeded', 'QR expired');

  const sessionSnap = await db.collection('classes').doc(classId).collection('sessions').doc(sessionId).get();
  if (!sessionSnap.exists || !sessionSnap.get('active')) throw new functions.https.HttpsError('failed-precondition', 'Session inactive');

  const sess = sessionSnap.data() as any;

  // Prefer teacher's live location if present; fallback to class campus
  let targetLat: number | null = typeof sess?.teacherLat === 'number' ? sess.teacherLat : null;
  let targetLng: number | null = typeof sess?.teacherLng === 'number' ? sess.teacherLng : null;
  let radiusMeters: number = typeof sess?.teacherRadiusMeters === 'number' ? sess.teacherRadiusMeters : 50;

  if (targetLat === null || targetLng === null) {
    const classSnap = await db.collection('classes').doc(classId).get();
    if (!classSnap.exists) throw new functions.https.HttpsError('not-found', 'Class not found');
    const { campusLat, campusLng, radiusMeters: classRadius = 50 } = classSnap.data() as any;
    targetLat = campusLat;
    targetLng = campusLng;
    radiusMeters = classRadius;
  }

  const toRad = (d: number) => (d * Math.PI) / 180;
  const R = 6371e3;
  const dLat = toRad(location.lat - targetLat);
  const dLon = toRad(location.lng - targetLng);
  const a = Math.sin(dLat / 2) ** 2 + Math.cos(toRad(targetLat)) * Math.cos(toRad(location.lat)) * Math.sin(dLon / 2) ** 2;
  const dist = 2 * R * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  if (dist > radiusMeters + Math.max(0, location.accuracy)) {
    throw new functions.https.HttpsError('permission-denied', `Outside geofence (dist≈${Math.round(dist)}m)`);
  }

  const profSnap = await db.collection('profiles').doc(uid).get();
  const enrolled = (profSnap.data()?.faceEmbedding as number[] | undefined);
  if (!enrolled) throw new functions.https.HttpsError('failed-precondition', 'Face not enrolled');

  // cosine similarity
  const dot = embedding.reduce((s, v, i) => s + v * enrolled[i], 0);
  const normE = Math.sqrt(embedding.reduce((s, v) => s + v * v, 0));
  const normR = Math.sqrt(enrolled.reduce((s, v) => s + v * v, 0));
  const similarity = dot / (normE * normR);
  if (!Number.isFinite(similarity) || similarity < 0.8) throw new functions.https.HttpsError('permission-denied', 'Face mismatch');

  const attRef = db.collection('attendance').doc();
  await attRef.set({
    student_id: uid,
    class_id: classId,
    session_id: sessionId,
    timestamp: admin.firestore.FieldValue.serverTimestamp(),
    method: 'QR+Face+GPS',
    gps_lat: location.lat,
    gps_long: location.lng,
    similarity,
  });

  return { success: true, similarity };
});

// AI Chat Assistant function
export const chatAssistant = functions.https.onCall(async (data, context) => {
  if (!context.auth) {
    throw new functions.https.HttpsError('unauthenticated', 'User must be signed in');
  }

  const { message, context: chatContext } = data as { message: string; context: string };
  
  if (!message || typeof message !== 'string') {
    throw new functions.https.HttpsError('invalid-argument', 'Message is required and must be a string');
  }

  try {
    // Try multiple environment variable formats (no hardcoded defaults)
    const openaiApiKey = process.env.OPENAI_API_KEY || process.env.OPENAI_KEY;
    
    if (!openaiApiKey) {
      console.error('OpenAI API key not found in environment variables');
      // Return a fallback response when OpenAI is not configured
      return {
        response: "I'm an AI study assistant! I can help you with:\n\n" +
                 "• Checking your attendance records\n" +
                 "• Viewing your marks and grades\n" +
                 "• Managing assignments and deadlines\n" +
                 "• Getting study recommendations\n" +
                 "• Planning your study schedule\n\n" +
                 "Try asking me questions like 'My attendance' or 'Pending assignments'!"
      };
    }

    const openai = new OpenAI({ apiKey: openaiApiKey });

    const systemPrompt = `You are an AI academic assistant for students in a college management system. 
You help students with:
- Study advice and recommendations
- Assignment planning and time management
- Academic performance analysis
- Schedule optimization
- Learning strategies

Student context: ${chatContext || 'No specific context provided'}

Provide helpful, encouraging, and educational responses. Keep responses concise but informative. Use emojis sparingly and only when appropriate.`;

    const completion = await openai.chat.completions.create({
      model: "gpt-3.5-turbo",
      messages: [
        {
          role: "system",
          content: systemPrompt
        },
        {
          role: "user",
          content: message
        }
      ],
      max_tokens: 300,
      temperature: 0.7,
    });

    const response = completion.choices[0]?.message?.content || "I'm sorry, I couldn't generate a response. Please try again.";
    
    return { response };
    
  } catch (error) {
    console.error('Error in chatAssistant function:', error);
    
    // Return a helpful fallback response instead of throwing an error
    return {
      response: "I'm having trouble connecting to my AI brain right now. In the meantime, you can:\n\n" +
               "• Use the quick suggestions above\n" +
               "• Check your attendance and marks\n" +
               "• View pending assignments\n" +
               "• Contact your teacher for immediate help\n\n" +
               "Please try again in a few moments! 🤖"
    };
  }
});
