import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { LiveAttendanceDemo } from "./LiveAttendanceDemo";
import { AIAssistantCard } from "./AIAssistantCard";
import { Monitor, Smartphone, Users } from "lucide-react";
import aiDemoImage from "@/assets/ai-assistant-demo.jpg";

export const DemoSection = () => {
  const [activeDemo, setActiveDemo] = useState("attendance");

  return (
    <section className="py-20 bg-muted/30">
      <div className="container mx-auto px-4">
        {/* Section Header */}
        <div className="text-center mb-16">
          <Badge variant="outline" className="mb-4">
            <Monitor className="w-4 h-4 mr-2" />
            Live Demo
          </Badge>
          <h2 className="text-3xl md:text-4xl font-bold tracking-tight mb-4">
            See it in action
          </h2>
          <p className="text-xl text-muted-foreground max-w-2xl mx-auto">
            Experience how Smart Curriculum simplifies attendance and enhances learning
          </p>
        </div>

        {/* Demo Tabs */}
        <Tabs value={activeDemo} onValueChange={setActiveDemo} className="w-full">
          <TabsList className="grid w-full max-w-md mx-auto grid-cols-2">
            <TabsTrigger value="attendance" className="flex items-center gap-2">
              <Users className="w-4 h-4" />
              Live Attendance
            </TabsTrigger>
            <TabsTrigger value="ai" className="flex items-center gap-2">
              <Smartphone className="w-4 h-4" />
              AI Assistant
            </TabsTrigger>
          </TabsList>

          <div className="mt-12">
            <TabsContent value="attendance" className="space-y-8">
              <div className="text-center mb-8">
                <h3 className="text-2xl font-semibold mb-2">Teacher's Live Dashboard</h3>
                <p className="text-muted-foreground">
                  Watch real-time attendance updates as students scan QR codes
                </p>
              </div>
              
              {/* Demo Container */}
              <div className="max-w-4xl mx-auto">
                <div className="relative">
                  {/* Browser Frame */}
                  <div className="bg-card border border-border rounded-t-lg px-4 py-2 flex items-center gap-2">
                    <div className="flex gap-1">
                      <div className="w-3 h-3 rounded-full bg-destructive" />
                      <div className="w-3 h-3 rounded-full bg-warning" />
                      <div className="w-3 h-3 rounded-full bg-success" />
                    </div>
                    <div className="flex-1 text-center text-sm text-muted-foreground">
                      classroom.smartcurriculum.edu/live
                    </div>
                  </div>
                  
                  {/* Demo Content */}
                  <div className="border border-t-0 border-border rounded-b-lg p-6 bg-background">
                    <LiveAttendanceDemo />
                  </div>
                </div>
              </div>

              {/* Feature Highlights */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6 max-w-4xl mx-auto mt-8">
                <div className="text-center p-4">
                  <div className="w-12 h-12 rounded-lg bg-success/10 text-success mx-auto mb-3 flex items-center justify-center">
                    <Monitor className="w-6 h-6" />
                  </div>
                  <h4 className="font-medium mb-1">Real-time Updates</h4>
                  <p className="text-sm text-muted-foreground">See attendance changes instantly</p>
                </div>
                <div className="text-center p-4">
                  <div className="w-12 h-12 rounded-lg bg-primary/10 text-primary mx-auto mb-3 flex items-center justify-center">
                    <Users className="w-6 h-6" />
                  </div>
                  <h4 className="font-medium mb-1">Class Overview</h4>
                  <p className="text-sm text-muted-foreground">Complete student roster at a glance</p>
                </div>
                <div className="text-center p-4">
                  <div className="w-12 h-12 rounded-lg bg-accent/10 text-accent mx-auto mb-3 flex items-center justify-center">
                    <Smartphone className="w-6 h-6" />
                  </div>
                  <h4 className="font-medium mb-1">Multiple Methods</h4>
                  <p className="text-sm text-muted-foreground">QR, GPS, and manual options</p>
                </div>
              </div>
            </TabsContent>

            <TabsContent value="ai" className="space-y-8">
              <div className="text-center mb-8">
                <h3 className="text-2xl font-semibold mb-2">AI Academic Assistant</h3>
                <p className="text-muted-foreground">
                  Personalized study recommendations based on attendance and performance
                </p>
              </div>

              {/* Mobile Demo */}
              <div className="max-w-6xl mx-auto grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">
                {/* Mobile Mockup */}
                <div className="relative">
                  <div className="relative mx-auto w-80">
                    {/* Phone Frame */}
                    <div className="relative bg-gray-900 rounded-[3rem] p-4 shadow-2xl">
                      <div className="bg-background rounded-[2.5rem] overflow-hidden">
                        {/* Status Bar */}
                        <div className="h-6 bg-background flex items-center justify-between px-6 text-xs">
                          <span>9:41</span>
                          <div className="flex gap-1">
                            <div className="w-4 h-2 bg-foreground rounded-sm" />
                            <div className="w-6 h-2 bg-foreground rounded-sm" />
                          </div>
                        </div>
                        
                        {/* App Content */}
                        <div className="p-4 min-h-[600px]">
                          <AIAssistantCard isDemo={true} />
                        </div>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Feature Details */}
                <div className="space-y-6">
                  <div className="space-y-4">
                    <div className="flex items-start gap-4">
                      <div className="w-8 h-8 rounded-lg bg-primary/10 text-primary flex items-center justify-center flex-shrink-0">
                        <span className="text-sm font-bold">1</span>
                      </div>
                      <div>
                        <h4 className="font-semibold mb-1">Smart Analysis</h4>
                        <p className="text-sm text-muted-foreground">
                          AI analyzes attendance patterns, test scores, and upcoming deadlines
                        </p>
                      </div>
                    </div>
                    
                    <div className="flex items-start gap-4">
                      <div className="w-8 h-8 rounded-lg bg-accent/10 text-accent flex items-center justify-center flex-shrink-0">
                        <span className="text-sm font-bold">2</span>
                      </div>
                      <div>
                        <h4 className="font-semibold mb-1">Personalized Suggestions</h4>
                        <p className="text-sm text-muted-foreground">
                          Get targeted study plans for weak subjects during free periods
                        </p>
                      </div>
                    </div>
                    
                    <div className="flex items-start gap-4">
                      <div className="w-8 h-8 rounded-lg bg-success/10 text-success flex items-center justify-center flex-shrink-0">
                        <span className="text-sm font-bold">3</span>
                      </div>
                      <div>
                        <h4 className="font-semibold mb-1">Action-Oriented Plans</h4>
                        <p className="text-sm text-muted-foreground">
                          Time-boxed activities with clear steps and progress tracking
                        </p>
                      </div>
                    </div>
                  </div>

                  {/* CTA */}
                  <div className="pt-4 border-t border-border">
                    <Button className="w-full sm:w-auto">
                      Try AI Assistant Demo
                    </Button>
                  </div>
                </div>
              </div>
            </TabsContent>
          </div>
        </Tabs>
      </div>
    </section>
  );
};