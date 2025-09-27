import { useState, useRef, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Badge } from "@/components/ui/badge";
import { Send, Bot, User, Clock } from "lucide-react";
import { getStudentAttendance, getStudentAssignments, getStudentTimetable, queryAI } from "@/services/dataService";

interface Message {
  id: string;
  text: string;
  sender: 'user' | 'bot';
  timestamp: Date;
  type?: 'text' | 'data';
}

interface StudentChatbotProps {
  studentId: string;
  className?: string;
}

export const StudentChatbot = ({ studentId, className = "" }: StudentChatbotProps) => {
  const [messages, setMessages] = useState<Message[]>([
    {
      id: '1',
      text: "Hi! I'm your AI study assistant. You can ask me about your attendance, marks, assignments, or get study advice!",
      sender: 'bot',
      timestamp: new Date(),
    }
  ]);
  const [inputValue, setInputValue] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const scrollAreaRef = useRef<HTMLDivElement>(null);

  const quickSuggestions = [
    "My attendance",
    "My marks", 
    "Free period advice",
    "Pending assignments",
    "Study tips"
  ];

  // Scroll to bottom when new messages are added
  useEffect(() => {
    if (scrollAreaRef.current) {
      const scrollContainer = scrollAreaRef.current.querySelector('[data-radix-scroll-area-viewport]');
      if (scrollContainer) {
        scrollContainer.scrollTop = scrollContainer.scrollHeight;
      }
    }
  }, [messages]);

  const handleRuleBasedQuery = async (query: string): Promise<string | null> => {
    const lowerQuery = query.toLowerCase();
    
    // Attendance queries
    if (lowerQuery.includes('attendance')) {
      const attendanceRecords = await getStudentAttendance(studentId);
      const total = attendanceRecords.length;
      const present = attendanceRecords.filter(r => r.status === 'Present').length;
      const percentage = total > 0 ? Math.round((present / total) * 100) : 0;
      
      return `Your overall attendance is ${percentage}%. You have attended ${present} out of ${total} classes. ${
        percentage >= 85 ? 'Great job maintaining excellent attendance! 🎉' :
        percentage >= 75 ? 'Your attendance is good, but try to improve it.' :
        'Your attendance is below average. Please attend classes regularly.'
      }`;
    }

    // Assignment queries
    if (lowerQuery.includes('assignment') || lowerQuery.includes('pending')) {
      const assignments = await getStudentAssignments(studentId);
      const pending = assignments.filter(a => a.status === 'Pending');
      const submitted = assignments.filter(a => a.status === 'Submitted');
      
      if (pending.length === 0) {
        return "Great! You have no pending assignments. Keep up the good work! ✨";
      }
      
      let response = `You have ${pending.length} pending assignments`;
      if (submitted.length > 0) {
        response += ` and ${submitted.length} submitted assignments awaiting grades`;
      }
      response += ". Here are the most urgent ones:\n\n";
      
      pending.slice(0, 3).forEach(assignment => {
        response += `• ${assignment.title} (Due: ${new Date(assignment.due_date).toLocaleDateString()})\n`;
      });
      
      return response;
    }

    // Marks/grades queries
    if (lowerQuery.includes('mark') || lowerQuery.includes('grade') || lowerQuery.includes('score')) {
      const assignments = await getStudentAssignments(studentId);
      const graded = assignments.filter(a => a.marks_obtained !== null && a.marks_obtained !== undefined);
      
      if (graded.length === 0) {
        return "No grades are available yet. Check back after your assignments are evaluated.";
      }
      
      let response = "Here are your recent grades:\n\n";
      graded.slice(0, 5).forEach(assignment => {
        response += `• ${assignment.title}: ${assignment.marks_obtained}/${assignment.max_marks}\n`;
      });
      
      const average = graded.reduce((sum, a) => sum + (a.marks_obtained! / a.max_marks * 100), 0) / graded.length;
      response += `\nYour average score is ${average.toFixed(1)}%`;
      
      return response;
    }

    // Timetable queries
    if (lowerQuery.includes('timetable') || lowerQuery.includes('schedule') || lowerQuery.includes('class')) {
      const timetable = await getStudentTimetable(studentId);
      
      if (timetable.length === 0) {
        return "No timetable data available. Please contact your administrator.";
      }
      
      let response = "Your schedule:\n\n";
      timetable.slice(0, 5).forEach(cls => {
        response += `• ${cls.start_time} - ${cls.end_time}: ${cls.subject_name} (${cls.room_no})\n`;
      });
      
      return response;
    }

    return null; // No rule matched
  };

  const callOpenAI = async (query: string): Promise<string> => {
    try {
      const attendanceRecords = await getStudentAttendance(studentId);
      const assignments = await getStudentAssignments(studentId);
      const total = attendanceRecords.length;
      const present = attendanceRecords.filter(r => r.status === 'Present').length;
      const attendance = total > 0 ? Math.round((present / total) * 100) : 0;
      const pendingCount = assignments.filter(a => a.status === 'Pending').length;
      
      const context = `Student: Chirag Sood, Attendance: ${attendance}%, Pending assignments: ${pendingCount}`;
      
      return await queryAI(query, context);
    } catch (error) {
      console.error('OpenAI API error:', error);
      return "I'm having trouble connecting to my AI brain right now. Please try again later! 🤖";
    }
  };

  const handleSendMessage = async (text: string) => {
    if (!text.trim()) return;

    const userMessage: Message = {
      id: Date.now().toString(),
      text: text.trim(),
      sender: 'user',
      timestamp: new Date(),
    };

    setMessages(prev => [...prev, userMessage]);
    setInputValue("");
    setIsLoading(true);

    try {
      // Try rule-based response first
      let botResponse = await handleRuleBasedQuery(text);
      
      // If no rule matched, use OpenAI
      if (!botResponse) {
        botResponse = await callOpenAI(text);
      }

      const botMessage: Message = {
        id: (Date.now() + 1).toString(),
        text: botResponse,
        sender: 'bot',
        timestamp: new Date(),
      };

      setMessages(prev => [...prev, botMessage]);
    } catch (error) {
      const errorMessage: Message = {
        id: (Date.now() + 1).toString(),
        text: "Sorry, I didn't understand that. Please try rephrasing your question or use one of the quick suggestions below!",
        sender: 'bot',
        timestamp: new Date(),
      };
      setMessages(prev => [...prev, errorMessage]);
    } finally {
      setIsLoading(false);
    }
  };

  const handleSuggestionClick = (suggestion: string) => {
    handleSendMessage(suggestion);
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSendMessage(inputValue);
    }
  };

  return (
    <Card className={`flex flex-col h-[600px] ${className}`}>
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center gap-2">
          <Bot className="w-5 h-5 text-primary" />
          AI Study Assistant
        </CardTitle>
      </CardHeader>

      <CardContent className="flex-1 flex flex-col p-0">
        {/* Messages */}
        <ScrollArea ref={scrollAreaRef} className="flex-1 px-4">
          <div className="space-y-4">
            {messages.map((message) => (
              <div
                key={message.id}
                className={`flex gap-3 ${
                  message.sender === 'user' ? 'justify-end' : 'justify-start'
                }`}
              >
                <div
                  className={`flex gap-2 max-w-[80%] ${
                    message.sender === 'user' ? 'flex-row-reverse' : 'flex-row'
                  }`}
                >
                  <div className={`w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0 ${
                    message.sender === 'user' 
                      ? 'bg-primary text-primary-foreground' 
                      : 'bg-muted text-muted-foreground'
                  }`}>
                    {message.sender === 'user' ? (
                      <User className="w-4 h-4" />
                    ) : (
                      <Bot className="w-4 h-4" />
                    )}
                  </div>
                  <div className={`rounded-lg p-3 ${
                    message.sender === 'user'
                      ? 'bg-primary text-primary-foreground'
                      : 'bg-muted text-muted-foreground'
                  }`}>
                    <p className="text-sm whitespace-pre-line">{message.text}</p>
                    <div className="flex items-center gap-1 mt-1 opacity-70">
                      <Clock className="w-3 h-3" />
                      <span className="text-xs">
                        {message.timestamp.toLocaleTimeString([], { 
                          hour: '2-digit', 
                          minute: '2-digit' 
                        })}
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            ))}
            
            {isLoading && (
              <div className="flex gap-3 justify-start">
                <div className="flex gap-2">
                  <div className="w-8 h-8 rounded-full bg-muted text-muted-foreground flex items-center justify-center flex-shrink-0">
                    <Bot className="w-4 h-4" />
                  </div>
                  <div className="bg-muted rounded-lg p-3">
                    <div className="flex gap-1">
                      <div className="w-2 h-2 bg-muted-foreground rounded-full animate-bounce" />
                      <div className="w-2 h-2 bg-muted-foreground rounded-full animate-bounce" style={{ animationDelay: '0.1s' }} />
                      <div className="w-2 h-2 bg-muted-foreground rounded-full animate-bounce" style={{ animationDelay: '0.2s' }} />
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>
        </ScrollArea>

        {/* Quick Suggestions */}
        <div className="px-4 py-3 border-t border-border">
          <div className="flex flex-wrap gap-2 mb-3">
            {quickSuggestions.map((suggestion) => (
              <Badge
                key={suggestion}
                variant="secondary"
                className="cursor-pointer hover:bg-accent"
                onClick={() => handleSuggestionClick(suggestion)}
              >
                {suggestion}
              </Badge>
            ))}
          </div>

          {/* Input */}
          <div className="flex gap-2">
            <Input
              value={inputValue}
              onChange={(e) => setInputValue(e.target.value)}
              onKeyPress={handleKeyPress}
              placeholder="Ask me about your attendance, marks, or study advice..."
              disabled={isLoading}
              className="flex-1"
            />
            <Button 
              onClick={() => handleSendMessage(inputValue)}
              disabled={isLoading || !inputValue.trim()}
              size="sm"
            >
              <Send className="w-4 h-4" />
            </Button>
          </div>
        </div>
      </CardContent>
    </Card>
  );
};