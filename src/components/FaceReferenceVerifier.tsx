import { useEffect, useRef, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { auth, db } from '@/integrations/firebase/client';
import { doc, setDoc } from 'firebase/firestore';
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

  const startCamera = async () => {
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

      const { data: publicUrlData } = supabase.storage.from(supabaseBucket).getPublicUrl(filePath);
      const url = publicUrlData.publicUrl;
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
      if (!user) throw new Error('Not signed in');
      if (!photoUrl) throw new Error('No reference photo URL saved yet');

      await startCamera();
      setMessage('Capturing live face...');
      const liveEmb = await captureFaceEmbedding(videoRef.current!);
      stopCamera();
      if (!liveEmb) throw new Error('No face detected from camera');

      setMessage('Generating embedding from reference photo...');
      const refEmb = await captureImageUrlEmbedding(photoUrl);
      if (!refEmb) throw new Error('No face detected in reference photo');

      const sim = cosineSimilarity(liveEmb, refEmb);
      if (!Number.isFinite(sim)) throw new Error('Embedding error');

      if (sim >= 0.8) {
        setMessage(`Match success. Similarity: ${sim.toFixed(3)}. Marking attendance...`);
        await setDoc(doc(db, 'attendance'), {
          student_id: studentId,
          timestamp: Date.now(),
          method: 'Face+SupabaseRef',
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


