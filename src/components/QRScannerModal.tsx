import { useState, useEffect, useRef } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Camera, X, AlertCircle } from "lucide-react";
import QrScanner from "qr-scanner";
import { useToast } from "@/hooks/use-toast";

interface QRScannerModalProps {
  isOpen: boolean;
  onClose: () => void;
  onScan: (data: string) => void;
  disabled?: boolean;
  disabledReason?: string;
}

export const QRScannerModal = ({ 
  isOpen, 
  onClose, 
  onScan, 
  disabled = false, 
  disabledReason 
}: QRScannerModalProps) => {
  const [hasCamera, setHasCamera] = useState(true);
  const [scanning, setScanning] = useState(false);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const scannerRef = useRef<QrScanner | null>(null);
  const { toast } = useToast();

  const startScanner = async () => {
    if (!videoRef.current || disabled) return;

    try {
      setCameraError(null);
      setScanning(true);

      // Check camera availability
      const hasCamera = await QrScanner.hasCamera();
      if (!hasCamera) {
        setHasCamera(false);
        setCameraError('No camera found on this device');
        setScanning(false);
        return;
      }

      // Create and start scanner
      scannerRef.current = new QrScanner(
        videoRef.current,
        (result) => {
          if (result?.data) {
            onScan(result.data);
            stopScanner();
            onClose();
            toast({
              title: "QR Code Scanned",
              description: "Processing attendance...",
            });
          }
        },
        {
          highlightScanRegion: true,
          highlightCodeOutline: true,
          preferredCamera: 'environment', // Back camera
        }
      );

      await scannerRef.current.start();
      setScanning(true);
    } catch (error) {
      console.error('Scanner error:', error);
      let errorMessage = 'Failed to access camera';
      
      if (error instanceof Error) {
        if (error.name === 'NotAllowedError') {
          errorMessage = 'Camera permission denied. Please allow camera access and try again.';
        } else if (error.name === 'NotFoundError') {
          errorMessage = 'No camera found on this device';
          setHasCamera(false);
        }
      }
      
      setCameraError(errorMessage);
      setScanning(false);
      
      toast({
        title: "Camera Error",
        description: errorMessage,
        variant: "destructive",
      });
    }
  };

  const stopScanner = () => {
    if (scannerRef.current) {
      scannerRef.current.stop();
      scannerRef.current.destroy();
      scannerRef.current = null;
    }
    setScanning(false);
  };

  useEffect(() => {
    if (isOpen && !disabled) {
      startScanner();
    } else {
      stopScanner();
    }

    return () => {
      stopScanner();
    };
  }, [isOpen, disabled]);

  const handleClose = () => {
    stopScanner();
    onClose();
  };

  return (
    <Dialog open={isOpen} onOpenChange={handleClose}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Camera className="w-5 h-5" />
            Scan QR Code for Attendance
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-4">
          {disabled && disabledReason && (
            <div className="flex items-center gap-2 p-3 bg-destructive/10 rounded-lg text-destructive text-sm">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{disabledReason}</span>
            </div>
          )}

          {!disabled && (
            <>
              {cameraError ? (
                <div className="text-center space-y-4 py-8">
                  <AlertCircle className="w-12 h-12 mx-auto text-destructive" />
                  <div>
                    <p className="font-medium text-destructive">Camera Error</p>
                    <p className="text-sm text-muted-foreground mt-1">{cameraError}</p>
                  </div>
                  <Button onClick={startScanner} variant="outline" size="sm">
                    Try Again
                  </Button>
                </div>
              ) : (
                <div className="space-y-3">
                  <div className="relative aspect-square bg-black rounded-lg overflow-hidden">
                    <video
                      ref={videoRef}
                      className="w-full h-full object-cover"
                      playsInline
                    />
                    {!scanning && (
                      <div className="absolute inset-0 flex items-center justify-center bg-black/50">
                        <div className="text-white text-center">
                          <Camera className="w-12 h-12 mx-auto mb-2 opacity-50" />
                          <p className="text-sm">Initializing camera...</p>
                        </div>
                      </div>
                    )}
                  </div>
                  
                  <div className="text-center">
                    <p className="text-sm text-muted-foreground">
                      Point your camera at the QR code to mark attendance
                    </p>
                    {hasCamera && (
                      <p className="text-xs text-muted-foreground mt-1">
                        Make sure the QR code is clearly visible and well-lit
                      </p>
                    )}
                  </div>
                </div>
              )}
            </>
          )}

          <div className="flex justify-center">
            <Button 
              onClick={handleClose} 
              variant="outline" 
              className="w-full"
            >
              <X className="w-4 h-4 mr-2" />
              Close Scanner
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
};