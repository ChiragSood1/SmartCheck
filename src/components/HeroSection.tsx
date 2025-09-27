import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { ArrowRight, Play, Zap, Brain } from "lucide-react";
import heroImage from "@/assets/hero-classroom.jpg";

export const HeroSection = () => {
  return (
    <section className="relative min-h-screen flex items-center justify-center overflow-hidden">
      {/* Background Gradient */}
      <div className="absolute inset-0 hero-gradient opacity-95" />
      <div className="absolute inset-0 bg-black/20" />
      
      {/* Background Image */}
      <div className="absolute inset-0 z-0">
        <img 
          src={heroImage} 
          alt="Modern classroom with smart attendance technology"
          className="w-full h-full object-cover opacity-30"
        />
      </div>
      
      {/* Content */}
      <div className="relative z-10 container mx-auto px-4 text-center text-white">
        {/* Badge */}
        <div className="animate-fade-in">
          <Badge variant="secondary" className="mb-6 bg-white/10 text-white border-white/20 hover:bg-white/20">
            <Zap className="w-4 h-4 mr-2" />
            AI-Powered Academic Assistant
          </Badge>
        </div>
        
        {/* Main Headline */}
        <div className="animate-slide-up">
          <h1 className="hero-title text-white mb-6">
            Save class time. Boost student productivity.
          </h1>
          
          <p className="hero-subtitle text-white/90 mb-8">
            Automate attendance with QR & GPS — intelligent study suggestions during free periods.
            Real-time tracking, personalized AI recommendations, and simple admin controls.
          </p>
        </div>
        
        {/* CTA Buttons */}
        <div className="animate-scale-in flex flex-col sm:flex-row gap-4 justify-center items-center mb-12">
          <Button size="lg" className="bg-white text-primary hover:bg-white/90 text-lg px-8 py-3">
            Request Pilot
            <ArrowRight className="ml-2 w-5 h-5" />
          </Button>
          <Button size="lg" variant="outline" className="border-white/30 text-white hover:bg-white/10 text-lg px-8 py-3">
            <Play className="mr-2 w-5 h-5" />
            View Demo
          </Button>
        </div>
        
        {/* Key Features Preview */}
        <div className="animate-fade-in flex flex-col sm:flex-row gap-8 justify-center items-center text-sm text-white/80">
          <div className="flex items-center gap-2">
            <div className="w-2 h-2 rounded-full bg-success animate-pulse" />
            QR Code Attendance
          </div>
          <div className="flex items-center gap-2">
            <div className="w-2 h-2 rounded-full bg-accent animate-pulse" />
            GPS Verification
          </div>
          <div className="flex items-center gap-2">
            <Brain className="w-4 h-4" />
            AI Study Assistant
          </div>
        </div>
      </div>
      
      {/* Scroll Indicator */}
      <div className="absolute bottom-8 left-1/2 transform -translate-x-1/2 animate-bounce">
        <div className="w-6 h-10 border-2 border-white/30 rounded-full flex justify-center">
          <div className="w-1 h-3 bg-white/60 rounded-full mt-2 animate-pulse" />
        </div>
      </div>
    </section>
  );
};