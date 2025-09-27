import React from 'react';
import { db } from '@/integrations/firebase/client';
import { doc, getDoc, setDoc } from 'firebase/firestore';

export function AdminClassGeofenceEditor() {
  const [classId, setClassId] = React.useState('');
  const [lat, setLat] = React.useState('');
  const [lng, setLng] = React.useState('');
  const [radius, setRadius] = React.useState('50');
  const [status, setStatus] = React.useState('');

  const load = async () => {
    try {
      setStatus('Loading...');
      const snap = await getDoc(doc(db, 'classes', classId));
      if (!snap.exists()) return setStatus('Class not found');
      const d = snap.data() as any;
      setLat(String(d.campusLat ?? ''));
      setLng(String(d.campusLng ?? ''));
      setRadius(String(d.radiusMeters ?? '50'));
      setStatus('Loaded.');
    } catch (e: any) {
      setStatus(e.message || 'Error');
    }
  };

  const save = async () => {
    try {
      setStatus('Saving...');
      const nlat = parseFloat(lat);
      const nlng = parseFloat(lng);
      const r = parseFloat(radius);
      if (!classId || !Number.isFinite(nlat) || !Number.isFinite(nlng) || !Number.isFinite(r)) {
        setStatus('Provide valid classId, lat, lng, radius');
        return;
      }
      await setDoc(doc(db, 'classes', classId), {
        campusLat: nlat,
        campusLng: nlng,
        radiusMeters: r,
      }, { merge: true });
      setStatus('Saved.');
    } catch (e: any) {
      setStatus(e.message || 'Error');
    }
  };

  return (
    <div className="space-y-3">
      <div className="grid grid-cols-1 md:grid-cols-4 gap-2">
        <input className="border rounded px-2 py-1" placeholder="Class ID" value={classId} onChange={e => setClassId(e.target.value)} />
        <input className="border rounded px-2 py-1" placeholder="Campus Lat" value={lat} onChange={e => setLat(e.target.value)} />
        <input className="border rounded px-2 py-1" placeholder="Campus Lng" value={lng} onChange={e => setLng(e.target.value)} />
        <input className="border rounded px-2 py-1" placeholder="Radius (m)" value={radius} onChange={e => setRadius(e.target.value)} />
      </div>
      <div className="flex gap-2">
        <button className="px-3 py-1 border rounded" onClick={load}>Load</button>
        <button className="px-3 py-1 border rounded" onClick={save}>Save</button>
        {status && <span className="text-sm text-muted-foreground">{status}</span>}
      </div>
    </div>
  );
}
