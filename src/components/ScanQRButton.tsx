import { useState } from "react";
import { Button } from "@/components/ui/button";
import { QrCode } from "lucide-react";
import { QRScannerModal } from "./QRScannerModal";
import { useLocationGate } from "@/hooks/useLocationGate";
import { useToast } from "@/hooks/use-toast";
import { markAttendance } from "@/services/dataService";

interface ScanQRButtonProps {
  studentId: string;
}

export const ScanQRButton = ({ studentId }: ScanQRButtonProps) => {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const { locationData } = useLocationGate();
  const { toast } = useToast();

  const isDisabled = !locationData?.isWithinRange || isProcessing;
  const disabledReason = !locationData?.isWithinRange 
    ? "Move closer to campus to scan" 
    : "Processing attendance...";

  const handleScan = async (qrData: string) => {
    if (!locationData) {
      toast({
        title: "Location Error",
        description: "Unable to get location data",
        variant: "destructive",
      });
      return;
    }

    setIsProcessing(true);
    
    try {
      const location = {
        lat: locationData.lat,
        lng: locationData.lng,
        accuracy: locationData.accuracy,
      };

      // Mark attendance in database
      const result = await markAttendance(studentId, qrData, location);
      
      if (result.success) {
        toast({
          title: "Attendance Marked Successfully",
          description: `Recorded at ${new Date().toLocaleTimeString()}`,
        });
      } else {
        toast({
          title: "Failed to Mark Attendance",
          description: "Please try again or contact support",
          variant: "destructive",
        });
      }
      
    } catch (error) {
      console.error('Failed to mark attendance:', error);
      toast({
        title: "Failed to Mark Attendance", 
        description: "Please try again or contact support",
        variant: "destructive",
      });
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <>
      <Button
        onClick={() => setIsModalOpen(true)}
        disabled={isDisabled}
        className="w-full h-14 text-base font-semibold bg-success hover:bg-success/90 text-success-foreground"
        size="lg"
      >
        <QrCode className="w-6 h-6 mr-3" />
        {isProcessing ? "Processing..." : "Scan QR Code to Mark Attendance"}
      </Button>

      <QRScannerModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        onScan={handleScan}
        disabled={isDisabled}
        disabledReason={disabledReason}
      />
    </>
  );
};