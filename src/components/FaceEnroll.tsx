import React, { useEffect, useRef, useState } from 'react';
import { auth } from '@/integrations/firebase/client';
import { captureFaceEmbedding, enrollFace } from '@/lib/face/faceClient';

export function FaceEnroll() {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [ready, setReady] = useState(false);
  const [status, setStatus] = useState('');

  useEffect(() => {
    let stream: MediaStream | null = null;
    (async () => {
      try {
        stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'user' } });
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          await videoRef.current.play();
          setReady(true);
        }
      } catch (e: any) {
        setStatus(e.message || 'Camera access denied');
      }
    })();
    return () => {
      stream?.getTracks().forEach(t => t.stop());
    };
  }, []);

  const handleEnroll = async () => {
    setStatus('Detecting face...');
    const user = auth.currentUser;
    if (!user) return setStatus('Not signed in');
    if (!videoRef.current) return setStatus('Camera not ready');
    const embedding = await captureFaceEmbedding(videoRef.current);
    if (!embedding) return setStatus('No face detected. Try better light and center your face.');
    await enrollFace(user.uid, embedding);
    setStatus('Face enrolled successfully.');
  };

  return (
    <div className="space-y-2">
      <video ref={videoRef} style={{ width: 320, height: 240, borderRadius: 8 }} muted />
      <div className="flex gap-2 items-center">
        <button className="px-3 py-1 border rounded" disabled={!ready} onClick={handleEnroll}>Enroll Face</button>
        <span className="text-sm text-muted-foreground">{status}</span>
      </div>
    </div>
  );
}
