import { useState } from 'react';
import { FaceVerifier } from './FaceVerifier';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

/**
 * Example usage of FaceVerifier component
 * This shows how to integrate the FaceVerifier into your app
 */
export function FaceVerifierExample() {
  const [studentId, setStudentId] = useState('');
  const [isVerifying, setIsVerifying] = useState(false);
  const [lastResult, setLastResult] = useState<{
    success: boolean;
    similarity: number;
  } | null>(null);

  const handleVerificationComplete = (success: boolean, similarity: number) => {
    setLastResult({ success, similarity });
    setIsVerifying(false);
  };

  const handleStartVerification = () => {
    if (!studentId.trim()) {
      alert('Please enter a student ID');
      return;
    }
    setIsVerifying(true);
    setLastResult(null);
  };

  return (
    <div className="max-w-4xl mx-auto p-6 space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>Face Verification Demo</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex gap-4">
            <Input
              placeholder="Enter Student ID (e.g., chirag123)"
              value={studentId}
              onChange={(e) => setStudentId(e.target.value)}
              disabled={isVerifying}
            />
            <Button 
              onClick={handleStartVerification}
              disabled={isVerifying || !studentId.trim()}
            >
              Start Verification
            </Button>
          </div>

          {lastResult && (
            <div className="p-4 rounded-lg border">
              <h3 className="font-semibold mb-2">Verification Result</h3>
              <p>Status: {lastResult.success ? '✅ Verified' : '❌ Failed'}</p>
              <p>Similarity: {lastResult.similarity.toFixed(3)}</p>
            </div>
          )}
        </CardContent>
      </Card>

      {studentId && (
        <FaceVerifier
          studentId={studentId}
          onVerificationComplete={handleVerificationComplete}
        />
      )}
    </div>
  );
}
