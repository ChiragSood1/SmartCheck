import { useEffect, useRef, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { auth, db } from '@/integrations/firebase/client';
import { doc, setDoc, addDoc, collection, serverTimestamp, getDoc } from 'firebase/firestore';
import { supabase } from '@/integrations/supabase/client';
import { captureFaceEmbedding, captureImageUrlEmbedding, cosineSimilarity } from '@/lib/face/faceClient';

interface Props {
  studentId: string;
  studentName: string;
  supabaseBucket?: string; // default: 'students'
}

export function FaceReferenceVerifier({ studentId, studentName, supabaseBucket = 'students' }: Props) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [uploading, setUploading] = useState(false);
  const [verifying, setVerifying] = useState(false);
  const [message, setMessage] = useState('');
  const [photoUrl, setPhotoUrl] = useState<string>('');

  useEffect(() => {
    return () => {
      const stream = videoRef.current?.srcObject as MediaStream | null;
      stream?.getTracks().forEach(t => t.stop());
    };
  }, []);

  // Load existing photo URL from Firestore on mount
  useEffect(() => {
    const loadStudentData = async () => {
      if (!studentId) return;
      try {
        setMessage('Checking for existing reference photo...');
        const studentDoc = await getDoc(doc(db, 'students', studentId));
        if (studentDoc.exists()) {
          const data = studentDoc.data();
          if (data.photoUrl) {
            setPhotoUrl(data.photoUrl);
            setMessage('Existing reference photo found. Ready to verify.');
          } else {
            setMessage('No reference photo found. Please upload one.');
          }
        }
      } catch (e: any) {
        setMessage(`Error loading student data: ${e.message}`);
      }
    };
    loadStudentData();
  }, [studentId]);

  const startCamera = async () => {
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      throw new Error('Camera not available. This feature requires a secure connection (HTTPS).');
    }
    const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'user' } });
    if (!videoRef.current) throw new Error('Camera not ready');
    videoRef.current.srcObject = stream;
    await videoRef.current.play();
  };

  const stopCamera = () => {
    const stream = videoRef.current?.srcObject as MediaStream | null;
    stream?.getTracks().forEach(t => t.stop());
  };

  const handleUpload = async (file: File) => {
    try {
      setUploading(true);
      setMessage('Uploading photo to Supabase...');

      const filePath = `${studentId}/${Date.now()}_${file.name}`;
      const { error: uploadError } = await supabase.storage.from(supabaseBucket).upload(filePath, file, {
        cacheControl: '3600',
        upsert: true,
      });
      if (uploadError) throw uploadError;

      // The bucket is private, so we must generate a signed URL, not a public one.
      // This URL will be valid for a long time (e.g., 10 years).
      const { data: signedUrlData, error: signedUrlError } = await supabase.storage
        .from(supabaseBucket)
        .createSignedUrl(filePath, 60 * 60 * 24 * 365 * 10); // 10 years in seconds

      if (signedUrlError) throw signedUrlError;

      const url = signedUrlData.signedUrl;
      setPhotoUrl(url);

      await setDoc(doc(db, 'students', studentId), {
        name: studentName,
        photoUrl: url,
      }, { merge: true });

      setMessage('Photo uploaded and URL saved to Firestore.');
    } catch (e: any) {
      setMessage(e.message || 'Upload failed');
    } finally {
      setUploading(false);
    }
  };

  const handleVerify = async () => {
    setVerifying(true);
    setMessage('Starting camera...');
    try {
      const user = auth.currentUser;
      if (!photoUrl) throw new Error('No reference photo URL saved yet');

      // The other components use an auth token to fetch the image.
      // We should do the same here for consistency, in case the URL isn't a long-lived signed URL.
      const authToken = user ? await user.getIdToken() : undefined;

      await startCamera();
      setMessage('Capturing live face...');
      const liveEmb = await captureFaceEmbedding(videoRef.current!);
      stopCamera();
      if (!liveEmb) throw new Error('No face detected from camera');

      setMessage('Generating embedding from reference photo...');
      // Since we are fetching a signed URL, we don't need an extra auth token here.
      // The token is already in the URL's query parameters.
      const refEmb = await captureImageUrlEmbedding(photoUrl, authToken); 

      if (!refEmb) throw new Error('No face detected in reference photo');

      const sim = cosineSimilarity(liveEmb, refEmb);
      if (!Number.isFinite(sim)) throw new Error('Embedding error');

      if (sim >= 0.8) {
        setMessage(`Match success. Similarity: ${sim.toFixed(3)}. Marking attendance...`);
        // Use addDoc and a consistent data structure for the attendance record
        await addDoc(collection(db, 'attendance'), {
          studentId: studentId,
          studentName: studentName,
          status: 'verified',
          timestamp: serverTimestamp(),
          method: 'face-reference-verifier',
          similarity: sim,
        });
        setMessage('Attendance marked!');
      } else {
        setMessage(`Face mismatch. Similarity: ${sim.toFixed(3)} (< 0.8)`);
      }
    } catch (e: any) {
      setMessage(e.message || 'Verification failed');
      stopCamera();
    } finally {
      setVerifying(false);
    }
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle>Reference Photo + Live Verify</CardTitle>
        <CardDescription>Upload reference to Supabase, store URL in Firestore, then verify via webcam.</CardDescription>
      </CardHeader>
      <CardContent>
        <div className="space-y-4">
          <div className="space-y-2">
            <label className="text-sm font-medium">Student</label>
            <div className="flex gap-2">
              <Input value={studentId} readOnly className="w-48" />
              <Input value={studentName} readOnly className="w-64" />
            </div>
          </div>

          <div className="space-y-2">
            <label className="text-sm font-medium">Upload Reference Photo (Supabase)</label>
            <input type="file" accept="image/*" onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) handleUpload(f);
            }} />
            {photoUrl && (
              <div className="text-sm text-muted-foreground break-all">Saved URL: {photoUrl}</div>
            )}
          </div>

          <div className="space-y-2">
            <label className="text-sm font-medium">Live Camera</label>
            <video ref={videoRef} style={{ width: 320, height: 240, borderRadius: 8 }} muted />
          </div>

          <div className="flex items-center gap-2">
            <Button disabled={uploading || verifying} onClick={handleVerify}>Verify & Mark Attendance</Button>
            <div className="text-sm text-muted-foreground">{message}</div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
