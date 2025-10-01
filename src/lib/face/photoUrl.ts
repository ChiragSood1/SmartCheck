import { db, functions } from '@/integrations/firebase/client';
import { doc, getDoc, collection as fsCollection, query, where, getDocs, limit } from 'firebase/firestore';
import { httpsCallable } from 'firebase/functions';

/**
 * Attempts to fetch a student's reference photo URL from Firestore.
 * Supports multiple collection names and field keys to be robust against naming differences.
 *
 * Collections tried (in order):
 * - 'students'
 * - 'studetn photos' (typo-friendly fallback)
 * - 'student photos'
 * - 'student_photos'
 *
 * Fields tried (in order):
 * - 'photoUrl'
 * - 'url'
 * - 'photo_url'
 * - 'supabaseUrl'
 * - 'imageUrl'
 *
 * Identifier fields tried (for query fallback when doc ID != studentId):
 * - 'studentId'
 * - 'uid'
 * - 'userId'
 * - 'id'
 */
export async function getStudentPhotoUrl(studentId: string, opts?: { studentName?: string; email?: string }): Promise<string | null> {
  const collections = ['students', 'studetn photos', 'student photos', 'student_photos', 'student-photos'];
  // Accept multiple variants and case-insensitive keys
  const urlKeyCandidatesLc = new Set([
    'photourl', 'photo_url', 'photo-url', 'photo',
    'url',
    'imageurl', 'image_url', 'image-url', 'image',
    'supabaseurl', 'supabase_url', 'supabase-url'
  ]);
  const idFields = ['studentId', 'uid', 'userId', 'id'];
  const nameFields = ['name', 'Name', 'fullName', 'displayName'];
  const studentName = opts?.studentName;
  const emailLocal = opts?.email ? opts.email.split('@')[0] : undefined;

  const sameNorm = (a?: string, b?: string) => {
    if (!a || !b) return false;
    return a.trim().toLowerCase() === b.trim().toLowerCase();
  };

  const extractUrl = (data: Record<string, unknown>): string | null => {
    // First, try exact preferred keys in common casings
    const preferredOrder = ['photoUrl', 'photourl', 'photo_url', 'url', 'imageUrl', 'imageurl', 'supabaseUrl', 'supabaseurl'];
    for (const k of preferredOrder) {
      const v = (data as any)[k];
      if (typeof v === 'string' && v.trim().length > 0) return v.trim();
    }
    // Then, case-insensitive scan of all fields
    for (const [k, v] of Object.entries(data)) {
      if (typeof v !== 'string') continue;
      const keyLc = k.toLowerCase();
      if (urlKeyCandidatesLc.has(keyLc)) {
        const s = v.trim();
        if (s.length > 0) return s;
      }
    }
    return null;
  };

  // First, try to resolve via privileged Cloud Function (if deployed)
  try {
    const callable = httpsCallable(functions as any, 'getStudentPhotoUrl');
    const resp: any = await callable({ studentId, studentName: opts?.studentName });
    const url = resp?.data?.url as string | undefined;
    if (url && typeof url === 'string' && url.trim()) return url.trim();
  } catch (e) {
    // Ignore and fall back to client-side reads
  }

  let permissionDenied = false;

  for (const col of collections) {
    try {
      // 1) Try document with ID = studentId
      const snap = await getDoc(doc(db, col, studentId));
      if (snap.exists()) {
        const data = snap.data() as Record<string, unknown>;
        const found = extractUrl(data);
        if (found) return found;
      }

      const colRef = fsCollection(db, col);

      // 2) Fallback: query by identifier field if document ID is not studentId
      for (const idKey of idFields) {
        try {
          const q = query(colRef, where(idKey as any, '==', studentId), limit(1));
          const qs = await getDocs(q);
          if (!qs.empty) {
            const docData = qs.docs[0].data() as Record<string, unknown>;
            const found = extractUrl(docData);
            if (found) return found;
          }
        } catch (err: any) {
          if (typeof err?.message === 'string' && err.message.includes('Missing or insufficient permissions')) {
            permissionDenied = true;
          }
          // ignore and try next id field
        }
      }

      // 3) Fallback: query by name field if provided (exact match, case-sensitive by Firestore)
      if (studentName) {
        for (const nameKey of nameFields) {
          try {
            const qName = query(colRef, where(nameKey as any, '==', studentName), limit(1));
            const qsName = await getDocs(qName);
            if (!qsName.empty) {
              const docData = qsName.docs[0].data() as Record<string, unknown>;
              const found = extractUrl(docData);
              if (found) return found;
            }
          } catch (err: any) {
            if (typeof err?.message === 'string' && err.message.includes('Missing or insufficient permissions')) {
              permissionDenied = true;
            }
            // ignore and try next name field
          }
        }
      }

      // 4) Final fallback: scan up to 100 docs and match name case-insensitively or by email local part
      try {
        const scan = await getDocs(query(colRef, limit(100)));
        for (const d of scan.docs) {
          const data = d.data() as Record<string, unknown>;
          const found = extractUrl(data);
          if (!found) continue;
          const n1 = (data['name'] as string | undefined) || (data['Name'] as string | undefined) || (data['fullName'] as string | undefined) || (data['displayName'] as string | undefined);
          if (sameNorm(n1, studentName) || (emailLocal && sameNorm(n1, emailLocal))) {
            return found;
          }
        }
      } catch (err: any) {
        if (typeof err?.message === 'string' && err.message.includes('Missing or insufficient permissions')) {
          permissionDenied = true;
        }
      }
    } catch (err: any) {
      if (typeof err?.message === 'string' && err.message.includes('Missing or insufficient permissions')) {
        permissionDenied = true;
      }
      // ignore and try next collection
    }
  }

  if (permissionDenied) {
    throw new Error("Permission denied while reading 'student-photos' (or alternate collections). Please update Firestore rules to allow read access for signed-in users or add an ownership rule for the requesting UID.");
  }

  return null;
}
