import { Brain, Clock, TrendingUp, BookOpen } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";

interface AISuggestion {
  id: string;
  type: "study" | "assignment" | "attendance" | "review";
  title: string;
  description: string;
  duration: string;
  priority: "high" | "medium" | "low";
  confidence: number;
}

interface AIAssistantCardProps {
  studentName?: string;
  suggestions?: AISuggestion[];
  isDemo?: boolean;
  onGetFullPlan?: () => void;
  onWhyThis?: () => void;
}

const demoSuggestions: AISuggestion[] = [
  {
    id: "1",
    type: "study",
    title: "Data Structures Practice",
    description: "Focus on Binary Trees - you scored 42% in last test",
    duration: "30 mins",
    priority: "high",
    confidence: 85
  },
  {
    id: "2", 
    type: "assignment",
    title: "Complete Algorithm Assignment",
    description: "Due in 2 days - start with sorting algorithms",
    duration: "45 mins",
    priority: "high",
    confidence: 92
  },
  {
    id: "3",
    type: "review",
    title: "Review Database Concepts", 
    description: "Quick recap before tomorrow's class",
    duration: "15 mins",
    priority: "medium",
    confidence: 78
  }
];

export const AIAssistantCard = ({ 
  studentName = "Riya", 
  suggestions = demoSuggestions,
  isDemo = false,
  onGetFullPlan,
  onWhyThis
}: AIAssistantCardProps) => {
  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case "high": return "destructive";
      case "medium": return "warning";
      case "low": return "secondary";
      default: return "secondary";
    }
  };

  const getTypeIcon = (type: string) => {
    switch (type) {
      case "study": return BookOpen;
      case "assignment": return Clock;
      case "attendance": return TrendingUp;
      case "review": return Brain;
      default: return BookOpen;
    }
  };

  return (
    <div className="ai-assistant-card animate-fade-in">
      <div className="flex items-center gap-3 mb-4">
        <div className="w-10 h-10 rounded-lg bg-accent text-accent-foreground flex items-center justify-center">
          <Brain className="w-5 h-5" />
        </div>
        <div>
          <h3 className="font-semibold text-lg">AI Academic Assistant</h3>
          <p className="text-sm text-muted-foreground">
            Good afternoon, {studentName} — you have a free period now
          </p>
        </div>
      </div>

      <div className="space-y-3">
        {suggestions.slice(0, 3).map((suggestion) => {
          const IconComponent = getTypeIcon(suggestion.type);
          return (
            <div key={suggestion.id} className="ai-suggestion-item">
              <div className="w-8 h-8 rounded-lg bg-primary/10 text-primary flex items-center justify-center flex-shrink-0">
                <IconComponent className="w-4 h-4" />
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 mb-1">
                  <h4 className="font-medium text-sm text-foreground truncate">
                    {suggestion.title}
                  </h4>
                  <Badge variant={getPriorityColor(suggestion.priority) as any} className="text-xs">
                    {suggestion.priority}
                  </Badge>
                </div>
                <p className="text-xs text-muted-foreground mb-2">
                  {suggestion.description}
                </p>
                <div className="flex items-center justify-between">
                  <span className="text-xs text-muted-foreground flex items-center gap-1">
                    <Clock className="w-3 h-3" />
                    {suggestion.duration}
                  </span>
                  <span className="text-xs text-accent font-medium">
                    {suggestion.confidence}% confidence
                  </span>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      <div className="flex gap-2 mt-4 pt-4 border-t border-border/50">
        <Button 
          size="sm" 
          className="flex-1" 
          onClick={onGetFullPlan || (() => {
            // Default action - could open a modal or navigate to detailed view
            console.log('Get full study plan clicked');
            alert('🎯 Full study plan feature will show detailed recommendations based on your performance data!');
          })}
        >
          Get Full Plan
        </Button>
        <Button 
          size="sm" 
          variant="outline" 
          className="flex-1"
          onClick={onWhyThis || (() => {
            // Default action - show explanation
            console.log('Why this clicked');
            alert('🤔 These suggestions are generated based on your:\n\n• Recent attendance patterns\n• Assignment scores\n• Upcoming deadlines\n• Class schedule\n• Learning preferences\n\nThe AI analyzes this data to provide personalized recommendations!');
          })}
        >
          Why This?
        </Button>
      </div>

      {isDemo && (
        <div className="mt-3 p-2 bg-muted/50 rounded-lg">
          <p className="text-xs text-muted-foreground text-center">
            ✨ AI-powered recommendations based on attendance, grades & schedule
          </p>
        </div>
      )}
    </div>
  );
};