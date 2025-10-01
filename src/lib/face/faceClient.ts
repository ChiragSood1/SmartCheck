import * as faceapi from 'face-api.js';
import { db } from '@/integrations/firebase/client';
import { doc, setDoc } from 'firebase/firestore';

let modelsLoaded = false;

export async function loadFaceModels() {
  if (modelsLoaded) return;
  
  // Try multiple model sources
  const modelSources = [
    '/models',
    'https://cdn.jsdelivr.net/npm/face-api.js@0.22.2/weights',
    'https://raw.githubusercontent.com/justadudewhohacks/face-api.js/master/weights'
  ];
  
  let loaded = false;
  
  for (const MODEL_URL of modelSources) {
    try {
      console.log(`Trying to load models from: ${MODEL_URL}`);
      await Promise.all([
        faceapi.nets.tinyFaceDetector.loadFromUri(MODEL_URL),
        faceapi.nets.faceLandmark68Net.loadFromUri(MODEL_URL),
        faceapi.nets.faceRecognitionNet.loadFromUri(MODEL_URL),
      ]);
      console.log(`Successfully loaded models from: ${MODEL_URL}`);
      loaded = true;
      break;
    } catch (error) {
      console.warn(`Failed to load models from ${MODEL_URL}:`, error);
      continue;
    }
  }
  
  if (!loaded) {
    throw new Error('Failed to load face models from any source');
  }
  
  modelsLoaded = true;
}

export async function captureFaceEmbedding(videoEl: HTMLVideoElement): Promise<number[] | null> {
  await loadFaceModels();
  const detection = await faceapi
    .detectSingleFace(videoEl, new faceapi.TinyFaceDetectorOptions())
    .withFaceLandmarks()
    .withFaceDescriptor();
  if (!detection) return null;
  return Array.from(detection.descriptor);
}

export async function enrollFace(uid: string, embedding: number[]) {
  await setDoc(doc(db, 'profiles', uid), {
    faceEmbedding: embedding,
    faceUpdatedAt: Date.now(),
  }, { merge: true });
}

export function cosineSimilarity(a: number[], b: number[]) {
  const dot = a.reduce((s, v, i) => s + v * b[i], 0);
  const normA = Math.sqrt(a.reduce((s, v) => s + v * v, 0));
  const normB = Math.sqrt(b.reduce((s, v) => s + v * v, 0));
  return dot / (normA * normB);
}

/**
 * Generates a face embedding from an image URL.
 * Handles private URLs (like from Supabase Storage) by accepting an optional authorization token.
 * @param imageUrl The URL of the image to process.
 * @param authToken Optional. The Bearer token for authorization if the URL is protected.
 */
export async function captureImageUrlEmbedding(imageUrl: string, authToken?: string): Promise<number[] | null> {
  await loadFaceModels();

  const fetchOptions: RequestInit = {};
  if (authToken) {
    fetchOptions.headers = { 'Authorization': `Bearer ${authToken}` };
  }

  // Manually fetch the image to handle potential CORS issues with credentials.
  // faceapi.fetchImage can be less reliable with authenticated cross-origin requests.
  const response = await fetch(imageUrl, fetchOptions);
  if (!response.ok) {
    throw new Error(`Failed to fetch image. Status: ${response.status} ${response.statusText}`);
  }
  const blob = await response.blob();
  const img = await faceapi.bufferToImage(blob);

  const detection = await faceapi
    .detectSingleFace(img, new faceapi.TinyFaceDetectorOptions())
    .withFaceLandmarks()
    .withFaceDescriptor();
  if (!detection) return null;
  return Array.from(detection.descriptor);
}
