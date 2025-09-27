import { useEffect, useRef, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { auth, db } from '@/integrations/firebase/client';
import { doc, getDoc, setDoc, serverTimestamp } from 'firebase/firestore';
import { 
  generateEmbeddingFromImageUrl, 
  generateEmbeddingFromVideo, 
  compareEmbeddings,
  isFaceMatch 
} from '@/lib/face/embeddingClient';

interface Student {
  id: string;
  name: string;
  photoUrl: string;
}

interface AttendanceRecord {
  studentId: string;
  studentName: string;
  status: 'verified' | 'failed';
  timestamp: any;
  similarity: number;
  method: string;
}

interface SimpleFaceVerifierProps {
  studentId: string;
  onVerificationComplete?: (success: boolean, similarity: number) => void;
}

/**
 * Simple Face Verifier Component
 * 
 * This component uses a simplified approach with pre-computed embeddings
 * to avoid the complexity and reliability issues of real-time face detection.
 * 
 * Features:
 * - Fetches student data from Firestore
 * - Generates embeddings from reference photo and live camera
 * - Compares embeddings using cosine similarity
 * - Updates attendance based on verification result
 */
export function SimpleFaceVerifier({ studentId, onVerificationComplete }: SimpleFaceVerifierProps) {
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

  // Cleanup camera stream on unmount
  useEffect(() => {
    return () => {
      const stream = videoRef.current?.srcObject as MediaStream | null;
      stream?.getTracks().forEach(track => track.stop());
    };
  }, []);

  /**
   * Fetches student data from Firestore
   */
  const fetchStudentData = async (): Promise<Student | null> => {
    try {
      setMessage('Fetching student data...');
      const studentDoc = await getDoc(doc(db, 'students', studentId));
      
      if (!studentDoc.exists()) {
        throw new Error('Student not found in database');
      }

      const studentData = studentDoc.data();
      if (!studentData.photoUrl) {
        throw new Error('No reference photo found for this student');
      }

      return {
        id: studentId,
        name: studentData.name || 'Unknown',
        photoUrl: studentData.photoUrl
      };
    } catch (error: any) {
      setMessage(`Error fetching student data: ${error.message}`);
      return null;
    }
  };

  /**
   * Starts the webcam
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
   * Stops the webcam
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
      const attendanceRef = doc(db, 'attendance');
      await setDoc(attendanceRef, {
        ...record,
        timestamp: serverTimestamp(),
        createdAt: new Date().toISOString()
      });
    } catch (error: any) {
      throw new Error(`Failed to update attendance: ${error.message}`);
    }
  };

  /**
   * Main verification process using embeddings
   */
  const handleVerification = async (): Promise<void> => {
    setVerifying(true);
    setMessage('Starting verification process...');

    try {
      // Step 1: Fetch student data
      const studentData = await fetchStudentData();
      if (!studentData) return;
      
      setStudent(studentData);
      setMessage('Student data loaded. Starting camera...');

      // Step 2: Start camera
      await startCamera();
      setMessage('Camera started. Please position your face in the frame...');

      // Wait for camera to stabilize
      await new Promise(resolve => setTimeout(resolve, 2000));

      // Step 3: Generate embeddings
      setMessage('Generating embeddings...');
      
      // Generate embedding from live camera
      const liveEmbedding = await generateEmbeddingFromVideo(videoRef.current!);
      stopCamera();

      // Generate embedding from reference photo
      setMessage('Processing reference photo...');
      const referenceEmbedding = await generateEmbeddingFromImageUrl(studentData.photoUrl);

      // Step 4: Compare embeddings
      setMessage('Comparing faces...');
      const similarity = compareEmbeddings(liveEmbedding, referenceEmbedding);
      const isVerified = isFaceMatch(liveEmbedding, referenceEmbedding, 0.7); // Lower threshold for demo

      const verificationResult = {
        success: isVerified,
        similarity,
        timestamp: new Date()
      };

      setLastVerification(verificationResult);

      // Step 5: Update attendance
      const attendanceRecord: AttendanceRecord = {
        studentId: studentData.id,
        studentName: studentData.name,
        status: isVerified ? 'verified' : 'failed',
        similarity,
        method: 'embedding-verification'
      };

      await updateAttendance(attendanceRecord);

      // Step 6: Show result
      if (isVerified) {
        setMessage(`✅ Verification successful! Similarity: ${similarity.toFixed(3)}`);
      } else {
        setMessage(`❌ Verification failed. Similarity: ${similarity.toFixed(3)} (minimum: 0.7)`);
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
      }
      setLoading(false);
    };

    loadStudent();
  }, [studentId]);

  return (
    <Card className="w-full max-w-2xl mx-auto">
      <CardHeader>
        <CardTitle>Simple Face Verification</CardTitle>
        <CardDescription>
          Verify your identity using embedding-based face recognition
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
            disabled={loading || verifying || !student?.photoUrl}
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
            <li>This uses a simplified embedding-based approach</li>
            <li>Position your face clearly in the camera frame</li>
            <li>Ensure good lighting for best results</li>
            <li>Similarity threshold: 0.7 (adjustable)</li>
          </ul>
        </div>
      </CardContent>
    </Card>
  );
}
