import { QrCode, MapPin, Brain, BarChart3, Clock, Shield } from "lucide-react";

const features = [
  {
    icon: QrCode,
    title: "QR Code Attendance",
    description: "Instant attendance marking with secure, time-limited QR codes. No more paper rolls or manual entry.",
    highlight: "Save 10+ minutes per class"
  },
  {
    icon: MapPin,
    title: "GPS Verification", 
    description: "Optional location-based verification ensures students are physically present in the classroom.",
    highlight: "99.7% accuracy rate"
  },
  {
    icon: Brain,
    title: "AI Academic Assistant",
    description: "Personalized study recommendations during free periods based on attendance, grades, and weak subjects.",
    highlight: "25% improvement in study efficiency"
  },
  {
    icon: BarChart3,
    title: "Real-time Analytics",
    description: "Live attendance dashboard with instant updates, trend analysis, and automated reports for administrators.",
    highlight: "Real-time insights"
  },
  {
    icon: Clock,
    title: "Smart Scheduling",
    description: "Automatic timetable integration with intelligent free period detection and personalized task suggestions.",
    highlight: "Zero manual configuration"
  },
  {
    icon: Shield,
    title: "Privacy & Security",
    description: "GDPR-compliant data handling with encrypted storage and minimal data retention policies.",
    highlight: "Enterprise-grade security"
  }
];

export const FeaturesSection = () => {
  return (
    <section className="py-20 bg-gradient-to-b from-background to-muted/30">
      <div className="container mx-auto px-4">
        {/* Section Header */}
        <div className="text-center mb-16">
          <h2 className="text-3xl md:text-4xl font-bold tracking-tight mb-4">
            Everything you need for modern attendance
          </h2>
          <p className="text-xl text-muted-foreground max-w-3xl mx-auto">
            Built for colleges and universities that want to reduce administrative burden 
            while increasing student engagement and academic performance.
          </p>
        </div>
        
        {/* Features Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
          {features.map((feature, index) => (
            <div key={index} className="feature-card group">
              <div className="feature-icon">
                <feature.icon className="w-8 h-8" />
              </div>
              
              <h3 className="text-xl font-semibold mb-3 group-hover:text-primary transition-colors">
                {feature.title}
              </h3>
              
              <p className="text-muted-foreground leading-relaxed mb-4">
                {feature.description}
              </p>
              
              <div className="inline-flex items-center text-sm font-medium text-accent">
                <div className="w-2 h-2 rounded-full bg-accent mr-2" />
                {feature.highlight}
              </div>
            </div>
          ))}
        </div>
        
        {/* Stats Section */}
        <div className="mt-20 grid grid-cols-2 md:grid-cols-4 gap-8 text-center">
          <div className="space-y-2">
            <div className="text-3xl font-bold text-primary">10+</div>
            <div className="text-sm text-muted-foreground">Minutes saved per class</div>
          </div>
          <div className="space-y-2">
            <div className="text-3xl font-bold text-accent">99.7%</div>
            <div className="text-sm text-muted-foreground">Attendance accuracy</div>
          </div>
          <div className="space-y-2">
            <div className="text-3xl font-bold text-success">25%</div>
            <div className="text-sm text-muted-foreground">Study efficiency boost</div>
          </div>
          <div className="space-y-2">
            <div className="text-3xl font-bold text-warning">2s</div>
            <div className="text-sm text-muted-foreground">Average scan time</div>
          </div>
        </div>
      </div>
    </section>
  );
};