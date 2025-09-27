import React, { useRef, useState } from 'react';
import * as faceapi from 'face-api.js';
import { enrollFace, loadFaceModels } from '@/lib/face/faceClient';
import { auth } from '@/integrations/firebase/client';

interface Props {
  onEnrolled?: () => void;
}

export function FaceEnrollFromImage({ onEnrolled }: Props) {
  const [status, setStatus] = useState('');
  const imgRef = useRef<HTMLImageElement>(null);

  const handleFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    try {
      const file = e.target.files?.[0];
      if (!file) return;
      setStatus('Loading models...');
      await loadFaceModels();

      const url = URL.createObjectURL(file);
      if (!imgRef.current) return;
      imgRef.current.src = url;

      await new Promise((res) => (imgRef.current!.onload = () => res(null)));
      setStatus('Detecting face...');
      const det = await faceapi
        .detectSingleFace(imgRef.current!, new faceapi.TinyFaceDetectorOptions())
        .withFaceLandmarks()
        .withFaceDescriptor();
      if (!det) throw new Error('No face detected. Try a clear, front-facing photo.');

      const emb = Array.from(det.descriptor);
      if (!auth.currentUser) throw new Error('Not signed in');
      await enrollFace(auth.currentUser.uid, emb);
      setStatus('Face enrolled successfully! Click Verify again.');
      onEnrolled?.();
    } catch (err: any) {
      setStatus(err.message || 'Error');
    }
  };

  return (
    <div className="space-y-2">
      <input type="file" accept="image/*" onChange={handleFile} />
      <img ref={imgRef} alt="preview" style={{ maxWidth: 260, display: 'block' }} />
      <div className="text-sm text-muted-foreground">{status}</div>
    </div>
  );
}