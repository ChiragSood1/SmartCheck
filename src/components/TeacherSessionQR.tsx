import React from 'react';
import { httpsCallable } from 'firebase/functions';
import { functions } from '@/integrations/firebase/client';
import QRCode from 'qrcode';

export function TeacherSessionQR({ classId }: { classId: string }) {
  const [qrUrl, setQrUrl] = React.useState<string>('');
  const [status, setStatus] = React.useState<string>('');

  const startSession = async () => {
    try {
      setStatus('Creating session...');
      const create = httpsCallable(functions, 'createClassSession');
      const res: any = await create({ classId, durationMinutes: 10 });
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
