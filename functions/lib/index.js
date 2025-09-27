"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
Object.defineProperty(exports, "__esModule", { value: true });
exports.chatAssistant = exports.verifyAttendance = exports.createClassSession = void 0;
const functions = __importStar(require("firebase-functions"));
const admin = __importStar(require("firebase-admin"));
const crypto = __importStar(require("crypto"));
const openai_1 = require("openai");
admin.initializeApp();
const db = admin.firestore();
async function getUserRole(uid) {
    const snap = await db.collection('profiles').doc(uid).get();
    return (snap.exists ? snap.data()?.role ?? null : null);
}
exports.createClassSession = functions.https.onCall(async (data, context) => {
    if (!context.auth)
        throw new functions.https.HttpsError('unauthenticated', 'Sign in');
    const { classId, durationMinutes = 10 } = data;
    // Verify teacher owns class OR user is admin
    const role = await getUserRole(context.auth.uid);
    const classSnap = await db.collection('classes').doc(classId).get();
    if (!classSnap.exists)
        throw new functions.https.HttpsError('not-found', 'Class not found');
    const classData = classSnap.data();
    const teacherUid = classData?.teacherUid;
    if (!(role === 'admin' || (teacherUid && teacherUid === context.auth.uid))) {
        throw new functions.https.HttpsError('permission-denied', 'Not authorized to start session');
    }
    const sessionRef = db.collection('classes').doc(classId).collection('sessions').doc();
    const nonce = crypto.randomBytes(8).toString('hex');
    const exp = Date.now() + durationMinutes * 60000;
    const payload = { classId, sessionId: sessionRef.id, exp, nonce };
    const secret = process.env.QR_SECRET;
    if (!secret)
        throw new Error('QR_SECRET not set');
    const signature = crypto.createHmac('sha256', String(secret))
        .update(JSON.stringify(payload))
        .digest('hex');
    await sessionRef.set({
        ...payload,
        active: true,
        qrTokenHash: signature,
        createdAt: admin.firestore.FieldValue.serverTimestamp(),
    });
    return { token: { ...payload, signature } };
});
exports.verifyAttendance = functions.https.onCall(async (data, context) => {
    if (!context.auth)
        throw new functions.https.HttpsError('unauthenticated', 'Sign in');
    const uid = context.auth.uid;
    const role = await getUserRole(uid);
    if (role && role !== 'student' && role !== 'admin') {
        throw new functions.https.HttpsError('permission-denied', 'Only students/admin can mark attendance');
    }
    const { token, embedding, location } = data;
    const secret = process.env.QR_SECRET;
    if (!secret)
        throw new Error('QR_SECRET not set');
    const { classId, sessionId, exp, nonce, signature } = token;
    const payload = { classId, sessionId, exp, nonce };
    const expectedSig = crypto.createHmac('sha256', String(secret))
        .update(JSON.stringify(payload)).digest('hex');
    if (expectedSig !== signature)
        throw new functions.https.HttpsError('permission-denied', 'Invalid QR');
    if (Date.now() > exp)
        throw new functions.https.HttpsError('deadline-exceeded', 'QR expired');
    const sessionSnap = await db.collection('classes').doc(classId).collection('sessions').doc(sessionId).get();
    if (!sessionSnap.exists || !sessionSnap.get('active'))
        throw new functions.https.HttpsError('failed-precondition', 'Session inactive');
    const classSnap = await db.collection('classes').doc(classId).get();
    if (!classSnap.exists)
        throw new functions.https.HttpsError('not-found', 'Class not found');
    const { campusLat, campusLng, radiusMeters = 50 } = classSnap.data();
    const toRad = (d) => (d * Math.PI) / 180;
    const R = 6371e3;
    const dLat = toRad(location.lat - campusLat);
    const dLon = toRad(location.lng - campusLng);
    const a = Math.sin(dLat / 2) ** 2 + Math.cos(toRad(campusLat)) * Math.cos(toRad(location.lat)) * Math.sin(dLon / 2) ** 2;
    const dist = 2 * R * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    if (dist > radiusMeters + Math.max(0, location.accuracy)) {
        throw new functions.https.HttpsError('permission-denied', 'Outside geofence');
    }
    const profSnap = await db.collection('profiles').doc(uid).get();
    const enrolled = profSnap.data()?.faceEmbedding;
    if (!enrolled)
        throw new functions.https.HttpsError('failed-precondition', 'Face not enrolled');
    // cosine similarity
    const dot = embedding.reduce((s, v, i) => s + v * enrolled[i], 0);
    const normE = Math.sqrt(embedding.reduce((s, v) => s + v * v, 0));
    const normR = Math.sqrt(enrolled.reduce((s, v) => s + v * v, 0));
    const similarity = dot / (normE * normR);
    if (!Number.isFinite(similarity) || similarity < 0.8)
        throw new functions.https.HttpsError('permission-denied', 'Face mismatch');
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
exports.chatAssistant = functions.https.onCall(async (data, context) => {
    if (!context.auth) {
        throw new functions.https.HttpsError('unauthenticated', 'User must be signed in');
    }
    const { message, context: chatContext } = data;
    if (!message || typeof message !== 'string') {
        throw new functions.https.HttpsError('invalid-argument', 'Message is required and must be a string');
    }
    try {
        // Try multiple environment variable formats
        const openaiApiKey = process.env.OPENAI_API_KEY ||
            process.env.OPENAI_KEY ||
            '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';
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
        const openai = new openai_1.OpenAI({ apiKey: openaiApiKey });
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
    }
    catch (error) {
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
