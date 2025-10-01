import React from 'react';
import { httpsCallable } from 'firebase/functions';
import { functions } from '@/integrations/firebase/client';
import QRCode from 'qrcode';

export function TeacherSessionQR({ classId }: { classId: string }) {
  const [qrUrl, setQrUrl] = React.useState<string>('');
  const [status, setStatus] = React.useState<string>('');

  const startSession = async () => {
    try {
      setStatus('Getting your location...');
      let teacherLat: number | undefined;
      let teacherLng: number | undefined;
      try {
        const pos = await new Promise<GeolocationPosition>((resolve, reject) => {
          if (!('geolocation' in navigator)) return reject(new Error('Geolocation not supported'));
          navigator.geolocation.getCurrentPosition(resolve, reject, { enableHighAccuracy: true, timeout: 10000, maximumAge: 0 });
        });
        teacherLat = pos.coords.latitude;
        teacherLng = pos.coords.longitude;
      } catch (e) {
        // If location denied, continue without it; backend will fallback to class geofence
        setStatus('Location permission denied or unavailable. Continuing without teacher location...');
      }

      setStatus('Creating session...');
      const create = httpsCallable(functions, 'createClassSession');
      const res: any = await create({ classId, durationMinutes: 10, teacherLat, teacherLng, teacherRadiusMeters: 25 });
      const token = res.data.token;
      const tokenStr = JSON.stringify(token);
      const dataUrl = await QRCode.toDataURL(tokenStr, { errorCorrectionLevel: 'M' });
      setQrUrl(dataUrl);
      setStatus('Session active.');
    } catch (e: any) {
      setStatus(e.message || 'Error');
    }
  };

  return (
    <div className="space-y-2">
      <button className="px-3 py-1 border rounded" onClick={startSession}>Start 10-min Session</button>
      {status && <div className="text-sm text-muted-foreground">{status}</div>}
      {qrUrl && <img src={qrUrl} alt="session QR" style={{ width: 240, height: 240 }} />}
    </div>
  );
}
