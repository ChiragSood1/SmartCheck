import { useEffect, useRef, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { auth, db } from '@/integrations/firebase/client';
import { doc, getDoc, setDoc, serverTimestamp, collection, addDoc } from 'firebase/firestore';
import { captureFaceEmbedding, captureImageUrlEmbedding, cosineSimilarity, loadFaceModels } from '@/lib/face/faceClient';

interface Student {
  id: string;
  name: string;
  photoUrl: string;
}

interface AttendanceRecord {
  studentId: string;
  studentName: string;
  status: 'verified' | 'failed';
  timestamp?: any; // Make timestamp optional as it's added later
  similarity: number;
  method: string;
}

interface FaceVerifierProps {
  studentId: string;
  onVerificationComplete?: (success: boolean, similarity: number) => void;
}

/**
 * FaceVerifier Component
 * 
 * This component handles the complete face verification workflow:
 * 1. Fetches student data from Firestore (including Supabase photo URL)
 * 2. Loads reference image from Supabase
 * 3. Captures live image from webcam
 * 4. Generates embeddings for both images using Face API.js
 * 5. Compares embeddings using cosine similarity
 * 6. Updates attendance collection based on verification result
 */
export function FaceVerifier({ studentId, onVerificationComplete }: FaceVerifierProps) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [student, setStudent] = useState<Student | null>(null);
  const [loading, setLoading] = useState(false);
  const [verifying, setVerifying] = useState(false);
  const [message, setMessage] = useState('');
  const [lastVerification, setLastVerification] = useState<{
    success: boolean;
    similarity: number;
    timestamp: Date;
  } | null>(null);
  const [modelsLoaded, setModelsLoaded] = useState(false);

  // Cleanup camera stream on unmount
  useEffect(() => {
    return () => {
      const stream = videoRef.current?.srcObject as MediaStream | null;
      stream?.getTracks().forEach(track => track.stop());
    };
  }, []);

  // Load face-api.js models on mount
  useEffect(() => {
    const loadModels = async () => {
      try {
        setMessage('Loading recognition models...');
        await loadFaceModels();
        setModelsLoaded(true);
        setMessage('Models loaded. Ready for verification.');
      } catch (error) {
        setMessage('❌ Failed to load face recognition models.');
      }
    };
    loadModels();
  }, []);

  /**
   * Fetches student data from Firestore
   * This includes the Supabase photo URL stored in the student document
   */
  const fetchStudentData = async (): Promise<Student | null> => {
    try {
      setMessage('Fetching student data...');

      // Resolve photo URL from multiple possible collections/fields
      const { getStudentPhotoUrl } = await import('@/lib/face/photoUrl');
      const current = auth.currentUser;
      const nameCandidate = current?.displayName || (current?.email ? current.email.split('@')[0] : undefined);
      const photoUrl = await getStudentPhotoUrl(studentId, { studentName: nameCandidate, email: current?.email || undefined });
      if (!photoUrl) {
        throw new Error('No reference photo found for this student');
      }

      // Best-effort fetch of name from the canonical 'students' collection
      let name = 'Unknown';
      try {
        const studentDoc = await getDoc(doc(db, 'students', studentId));
        if (studentDoc.exists()) {
          name = (studentDoc.data() as any).name || name;
        }
      } catch {}

      return {
        id: studentId,
        name,
        photoUrl,
      };
    } catch (error: any) {
      setMessage(`Error fetching student data: ${error.message}`);
      return null;
    }
  };

  /**
   * Starts the webcam and captures video stream
   */
  const startCamera = async (): Promise<void> => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ 
        video: { 
          facingMode: 'user',
          width: { ideal: 640 },
          height: { ideal: 480 }
        } 
      });
      
      if (!videoRef.current) {
        throw new Error('Video element not available');
      }
      
      videoRef.current.srcObject = stream;
      await videoRef.current.play();
    } catch (error: any) {
      throw new Error(`Camera access failed: ${error.message}`);
    }
  };

  /**
   * Stops the webcam stream
   */
  const stopCamera = (): void => {
    const stream = videoRef.current?.srcObject as MediaStream | null;
    stream?.getTracks().forEach(track => track.stop());
  };

  /**
   * Updates the attendance collection in Firestore
   */
  const updateAttendance = async (record: AttendanceRecord): Promise<void> => {
    try {
      // Use addDoc to create a new document with a unique ID in the 'attendance' collection
      await addDoc(collection(db, 'attendance'), {
        ...record,
        timestamp: serverTimestamp(),
        createdAt: new Date().toISOString()
      });
    } catch (error: any) {
      throw new Error(`Failed to update attendance: ${error.message}`);
    }
  };

  /**
   * Main verification process
   * 1. Loads student data
   * 2. Captures live image from webcam
   * 3. Generates embeddings for both images
   * 4. Compares embeddings and updates attendance
   */
  const handleVerification = async (): Promise<void> => {
    setVerifying(true);
    setMessage('Starting verification process...');

    try {
      // Step 1: Use already loaded student data
      if (!student) {
        throw new Error("Student data not loaded yet. Please wait.");
      }

      // Step 2: Start camera
      await startCamera();
      setMessage('Camera started. Please position your face in the frame...');

      // Wait a moment for camera to stabilize
      await new Promise(resolve => setTimeout(resolve, 1000));

      // Step 3: Capture live face embedding
      setMessage('Capturing live face...');
      const liveEmbedding = await captureFaceEmbedding(videoRef.current!);
      stopCamera();

      if (!liveEmbedding) {
        throw new Error('No face detected in live image. Please ensure your face is visible and well-lit.');
      }

      // Step 4: Generate reference face embedding from Supabase URL
      setMessage('Processing reference photo...');
      let referenceEmbedding;
      try {
        // Get the current user's token to authorize the image fetch from Supabase
        const user = auth.currentUser;
        const authToken = user ? await user.getIdToken() : undefined;

        referenceEmbedding = await captureImageUrlEmbedding(student.photoUrl, authToken);
      } catch (error: any) {
        throw new Error(`Failed to process reference photo: ${error.message}`);
      }

      if (!referenceEmbedding) {
        throw new Error('No face detected in reference photo. Please contact administrator.');
      }

      // Step 5: Compare embeddings using cosine similarity
      setMessage('Comparing faces...');
      const similarity = cosineSimilarity(liveEmbedding, referenceEmbedding);

      if (!Number.isFinite(similarity)) {
        throw new Error('Face comparison failed. Please try again.');
      }

      const isVerified = similarity >= 0.8;
      const verificationResult = {
        success: isVerified,
        similarity,
        timestamp: new Date()
      };

      setLastVerification(verificationResult);

      // Step 6: Update attendance collection
      const attendanceRecord: AttendanceRecord = {
        studentId: student.id,
        studentName: student.name,
        status: isVerified ? 'verified' : 'failed',
        similarity,
        method: 'face-verification'
      };

      await updateAttendance(attendanceRecord);

      // Step 7: Show result
      if (isVerified) {
        setMessage(`✅ Verification successful! Similarity: ${similarity.toFixed(3)}`);
      } else {
        setMessage(`❌ Verification failed. Similarity: ${similarity.toFixed(3)} (minimum: 0.8)`);
      }

      // Callback for parent component
      onVerificationComplete?.(isVerified, similarity);

    } catch (error: any) {
      setMessage(`❌ Error: ${error.message}`);
      stopCamera();
    } finally {
      setVerifying(false);
    }
  };

  /**
   * Loads student data on component mount
   */
  useEffect(() => {
    const loadStudent = async () => {
      setLoading(true);
      const studentData = await fetchStudentData();
      if (studentData) {
        setStudent(studentData);
        // Clear initial loading message if models are already loaded
        if (modelsLoaded) setMessage('Ready for verification.');
      }
      setLoading(false);
    };

    if (studentId) loadStudent();
  }, [studentId]);

  return (
    <Card className="w-full max-w-2xl mx-auto">
      <CardHeader>
        <CardTitle>Face Verification System</CardTitle>
        <CardDescription>
          Verify your identity using facial recognition technology
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-6">
        {/* Student Info Display */}
        {student && (
          <div className="p-4 bg-muted rounded-lg">
            <h3 className="font-semibold mb-2">Student Information</h3>
            <div className="grid grid-cols-2 gap-4 text-sm">
              <div>
                <span className="text-muted-foreground">ID:</span>
                <span className="ml-2 font-mono">{student.id}</span>
              </div>
              <div>
                <span className="text-muted-foreground">Name:</span>
                <span className="ml-2">{student.name}</span>
              </div>
            </div>
            <div className="mt-2">
              <span className="text-muted-foreground">Reference Photo:</span>
              <Badge variant="outline" className="ml-2">
                {student.photoUrl ? 'Available' : 'Not Found'}
              </Badge>
            </div>
          </div>
        )}

        {/* Camera Preview */}
        <div className="space-y-2">
          <label className="text-sm font-medium">Live Camera Feed</label>
          <div className="relative">
            <video
              ref={videoRef}
              className="w-full max-w-md h-64 object-cover rounded-lg border-2 border-border"
              muted
              playsInline
            />
            {verifying && (
              <div className="absolute inset-0 bg-black/50 flex items-center justify-center rounded-lg">
                <div className="text-white text-center">
                  <div className="animate-spin w-8 h-8 border-2 border-white border-t-transparent rounded-full mx-auto mb-2"></div>
                  <div className="text-sm">Processing...</div>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Verification Button */}
        <div className="space-y-4">
          <Button
            onClick={handleVerification}
            disabled={loading || verifying || !student?.photoUrl || !modelsLoaded}
            className="w-full"
            size="lg"
          >
            {loading ? 'Loading...' : verifying ? 'Verifying...' : 'Start Face Verification'}
          </Button>

          {/* Status Message */}
          {message && (
            <div className="p-3 rounded-lg bg-muted text-sm">
              {message}
            </div>
          )}

          {/* Last Verification Result */}
          {lastVerification && (
            <div className="p-4 rounded-lg border">
              <h4 className="font-semibold mb-2">Last Verification Result</h4>
              <div className="grid grid-cols-2 gap-4 text-sm">
                <div>
                  <span className="text-muted-foreground">Status:</span>
                  <Badge 
                    variant={lastVerification.success ? "default" : "destructive"}
                    className="ml-2"
                  >
                    {lastVerification.success ? 'Verified' : 'Failed'}
                  </Badge>
                </div>
                <div>
                  <span className="text-muted-foreground">Similarity:</span>
                  <span className="ml-2 font-mono">
                    {lastVerification.similarity.toFixed(3)}
                  </span>
                </div>
                <div className="col-span-2">
                  <span className="text-muted-foreground">Time:</span>
                  <span className="ml-2">
                    {lastVerification.timestamp.toLocaleString()}
                  </span>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Instructions */}
        <div className="text-xs text-muted-foreground space-y-1">
          <p><strong>Instructions:</strong></p>
          <ul className="list-disc list-inside space-y-1 ml-2">
            <li>Ensure good lighting and clear visibility of your face</li>
            <li>Look directly at the camera</li>
            <li>Keep your face centered in the frame</li>
            <li>Remove glasses or hats if they obstruct your face</li>
          </ul>
        </div>
      </CardContent>
    </Card>
  );
}
