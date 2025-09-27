import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { MapPin, RefreshCw, CheckCircle2, AlertCircle } from "lucide-react";
import { useLocationGate } from "@/hooks/useLocationGate";

export const LocationVerificationCard = () => {
  const { locationData, loading, error, refreshLocation, permissionGranted } = useLocationGate();

  const formatCoordinate = (coord: number): string => {
    return coord.toFixed(6);
  };

  const getStatusIcon = () => {
    if (loading) return <RefreshCw className="w-4 h-4 animate-spin text-muted-foreground" />;
    if (error || !permissionGranted) return <AlertCircle className="w-4 h-4 text-destructive" />;
    if (locationData?.isWithinRange) return <CheckCircle2 className="w-4 h-4 text-success" />;
    return <MapPin className="w-4 h-4 text-warning" />;
  };

  const getStatusText = (): string => {
    if (loading) return "Getting location...";
    if (error) return error;
    if (!permissionGranted) return "Location permission required";
    if (!locationData) return "No location data";
    return locationData.isWithinRange ? "Within allowed range" : "Outside allowed range";
  };

  const getStatusBadge = () => {
    if (loading || !locationData) return null;
    if (error || !permissionGranted) return <Badge variant="destructive">Permission Required</Badge>;
    
    return (
      <Badge variant={locationData.isWithinRange ? "default" : "secondary"} className={
        locationData.isWithinRange ? "bg-success text-success-foreground" : "bg-warning text-warning-foreground"
      }>
        {locationData.isWithinRange ? "In Range" : "Out of Range"}
      </Badge>
    );
  };

  return (
    <Card className="bg-gradient-to-r from-success/5 to-primary/5 border-success/20">
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          <CardTitle className="text-lg flex items-center gap-2">
            <MapPin className="w-5 h-5 text-primary" />
            Location Verification
          </CardTitle>
          <Button 
            variant="ghost" 
            size="sm" 
            onClick={refreshLocation}
            disabled={loading}
            className="h-8 px-2"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
            Refresh
          </Button>
        </div>
      </CardHeader>
      <CardContent className="space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            {getStatusIcon()}
            <span className="text-sm font-medium">Current Location</span>
            {getStatusBadge()}
          </div>
        </div>

        {locationData && (
          <div className="space-y-1">
            <div className="text-xs text-muted-foreground">
              <span>Lat: {formatCoordinate(locationData.lat)}, Lng: {formatCoordinate(locationData.lng)}</span>
            </div>
            <div className="text-xs text-muted-foreground">
              Accuracy: ±{Math.round(locationData.accuracy)}m
            </div>
          </div>
        )}

        <div className={`text-xs ${
          locationData?.isWithinRange 
            ? 'text-success' 
            : error || !permissionGranted 
              ? 'text-destructive' 
              : 'text-warning'
        }`}>
          {getStatusText()}
        </div>

        {locationData && (
          <div className="text-xs text-muted-foreground">
            Last updated: {locationData.lastUpdated.toLocaleTimeString()}
          </div>
        )}
      </CardContent>
    </Card>
  );
};