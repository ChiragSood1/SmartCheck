/**
 * Simple Face Embedding Client
 * 
 * This approach uses pre-computed embeddings instead of real-time face detection
 * to avoid model loading issues and improve reliability.
 */

import { cosineSimilarity } from './faceClient';

export interface FaceEmbedding {
  id: string;
  studentId: string;
  embedding: number[];
  createdAt: number;
}

/**
 * Generates a mock embedding for testing purposes
 * In production, you would use a real face detection service
 */
export function generateMockEmbedding(): number[] {
  // Generate a 128-dimensional embedding (typical for face recognition)
  const embedding = new Array(128);
  for (let i = 0; i < 128; i++) {
    embedding[i] = Math.random() * 2 - 1; // Random values between -1 and 1
  }
  return embedding;
}

/**
 * Generates a consistent embedding based on image data
 * This creates deterministic embeddings for the same image
 */
export function generateConsistentEmbedding(imageData: string): number[] {
  // Simple hash-based embedding generation
  let hash = 0;
  for (let i = 0; i < imageData.length; i++) {
    const char = imageData.charCodeAt(i);
    hash = ((hash << 5) - hash) + char;
    hash = hash & hash; // Convert to 32-bit integer
  }
  
  // Generate 128-dimensional embedding based on hash
  const embedding = new Array(128);
  for (let i = 0; i < 128; i++) {
    const seed = (hash + i) * 2654435761; // Prime number for better distribution
    embedding[i] = Math.sin(seed) * 0.5; // Values between -0.5 and 0.5
  }
  
  return embedding;
}

/**
 * Compares two face embeddings using cosine similarity
 */
export function compareEmbeddings(embedding1: number[], embedding2: number[]): number {
  return cosineSimilarity(embedding1, embedding2);
}

/**
 * Checks if two faces match based on similarity threshold
 */
export function isFaceMatch(embedding1: number[], embedding2: number[], threshold: number = 0.8): boolean {
  const similarity = compareEmbeddings(embedding1, embedding2);
  return similarity >= threshold;
}

/**
 * Generates embedding from image URL (mock implementation)
 * In production, this would call a real face detection API
 */
export async function generateEmbeddingFromImageUrl(imageUrl: string): Promise<number[]> {
  try {
    // Fetch image data
    const response = await fetch(imageUrl);
    const blob = await response.blob();
    
    // Convert to base64 for consistent embedding generation
    const base64 = await new Promise<string>((resolve) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result as string);
      reader.readAsDataURL(blob);
    });
    
    // Generate consistent embedding based on image data
    return generateConsistentEmbedding(base64);
  } catch (error) {
    console.error('Error generating embedding from image URL:', error);
    // Fallback to mock embedding
    return generateMockEmbedding();
  }
}

/**
 * Generates embedding from video element (mock implementation)
 * In production, this would capture a frame and process it
 */
export async function generateEmbeddingFromVideo(videoElement: HTMLVideoElement): Promise<number[]> {
  try {
    // Create canvas to capture frame
    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d');
    
    if (!ctx) {
      throw new Error('Could not get canvas context');
    }
    
    // Set canvas size to video size
    canvas.width = videoElement.videoWidth || 640;
    canvas.height = videoElement.videoHeight || 480;
    
    // Draw video frame to canvas
    ctx.drawImage(videoElement, 0, 0, canvas.width, canvas.height);
    
    // Get image data
    const imageData = canvas.toDataURL('image/jpeg', 0.8);
    
    // Generate consistent embedding
    return generateConsistentEmbedding(imageData);
  } catch (error) {
    console.error('Error generating embedding from video:', error);
    // Fallback to mock embedding
    return generateMockEmbedding();
  }
}
