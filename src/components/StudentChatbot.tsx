import { useState, useRef, useEffect } from "react";
import type React from "react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Send, Bot, User, Clock, Sparkles } from "lucide-react";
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
  const STORAGE_KEY = "studentChatbot:messages";
  const initialGreeting: Message = {
    id: '1',
    text: "Hey there! I’m your study buddy. Ask me about attendance, marks, assignments, exam prep, or time management — I’m here to help and cheer you on!",
    sender: 'bot',
    timestamp: new Date(),
  };

  const [messages, setMessages] = useState<Message[]>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as Message[];
        // Re-hydrate timestamps
        return parsed.map(m => ({ ...m, timestamp: new Date(m.timestamp) }));
      }
    } catch {}
    return [initialGreeting];
  });
  const [inputValue, setInputValue] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const scrollAreaRef = useRef<HTMLDivElement>(null);

  const [quickSuggestions, setQuickSuggestions] = useState<string[]>([
    "My attendance",
    "My marks",
    "Make a study plan",
    "Pending assignments",
    "Stress tips"
  ]);

  // Scroll to bottom when new messages are added and persist to storage
  useEffect(() => {
    if (scrollAreaRef.current) {
      const scrollContainer = scrollAreaRef.current.querySelector('[data-radix-scroll-area-viewport]');
      if (scrollContainer) {
        scrollContainer.scrollTop = scrollContainer.scrollHeight;
      }
    }
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(messages));
    } catch {}
  }, [messages]);

  const handleRuleBasedQuery = async (query: string): Promise<string | null> => {
    const lower = query.toLowerCase();

    // Attendance overview
    if (lower.includes('attendance')) {
      const attendanceRecords = await getStudentAttendance(studentId);
      const total = attendanceRecords.length;
      const present = attendanceRecords.filter(r => r.status === 'Present').length;
      const percentage = total > 0 ? Math.round((present / total) * 100) : 0;

      return [
        `Your overall attendance is ${percentage}%. You’ve attended ${present} of ${total} classes. ${
          percentage >= 85 ? 'Amazing consistency — keep it up! 🎉' :
          percentage >= 75 ? 'You’re doing fine; a little push can take you above 85%!' :
          'Let’s boost this together — small steps will compound fast.'
        }`,
        '',
        'Quick tips to improve:',
        '• Set a regular sleep schedule and prep the night before',
        '• Remind a friend/classmate to nudge you — accountability works',
        '• If you miss a class, skim the notes same day to stay in the loop'
      ].join('\n');
    }

    // Assignments
    if (lower.includes('assignment') || lower.includes('pending')) {
      const assignments = await getStudentAssignments(studentId);
      const pending = assignments.filter(a => a.status === 'Pending');
      const submitted = assignments.filter(a => a.status === 'Submitted');

      if (pending.length === 0) {
        return "Lovely — no pending assignments right now. Want me to help plan revision for the next quiz? ✨";
      }

      let response = `You have ${pending.length} pending assignment(s)`;
      if (submitted.length > 0) response += ` and ${submitted.length} submitted awaiting grades`;
      response += `. Here are the top ones to tackle next:\n\n`;
      pending.slice(0, 3).forEach(a => {
        response += `• ${a.title} (Due: ${new Date(a.due_date).toLocaleDateString()})\n`;
      });
      response += "\nTip: Block 45–60 mins/day for deep work; start with the nearest deadline.";
      return response;
    }

    // Marks
    if (lower.includes('mark') || lower.includes('grade') || lower.includes('score')) {
      const assignments = await getStudentAssignments(studentId);
      const graded = assignments.filter(a => a.marks_obtained != null && a.marks_obtained !== undefined);
      if (graded.length === 0) return "No grades available yet — want me to track upcoming due dates instead?";

      let response = "Here are your recent grades:\n\n";
      graded.slice(0, 5).forEach(a => {
        response += `• ${a.title}: ${a.marks_obtained}/${a.max_marks}\n`;
      });
      const avg = graded.reduce((sum, a) => sum + (a.marks_obtained! / a.max_marks * 100), 0) / graded.length;
      response += `\nYour average so far is ${avg.toFixed(1)}%. Great progress — we can push this even higher with a steady routine!`;
      return response;
    }

    // Timetable overview
    if (lower.includes('timetable') || lower.includes('schedule') || lower.includes('class')) {
      const timetable = await getStudentTimetable(studentId);
      if (timetable.length === 0) return "I don’t see timetable data yet. Want me to create a sample weekly plan?";

      let response = "Your next few classes:\n\n";
      timetable.slice(0, 5).forEach(cls => {
        response += `• ${cls.day} ${cls.start_time}–${cls.end_time}: ${cls.subject_name} (${cls.room_no})\n`;
      });
      response += "\nWould you like a quick revision checklist for tomorrow’s classes?";
      return response;
    }

    // Study plan / time management
    if (lower.includes('study plan') || lower.includes('study timetable') || lower.includes('plan my study')) {
      // Ask clarifying questions if no subject/timeframe
      return "I’d love to build a study plan for you! Tell me: which subject(s), how many days, and how many hours per day can you commit?";
    }

    if (lower.includes('time') || lower.includes('manage') || lower.includes('productivity')) {
      return [
        "Practical time management game plan:",
        "1) Use Pomodoro: 25 min focus + 5 min break (4 cycles, then 20 min break)",
        "2) Prioritize with the Eisenhower matrix (Urgent/Important first)",
        "3) Plan tomorrow tonight — list 3 key tasks",
        "4) Study in distraction-free blocks (phone away, websites blocked)",
        "Want me to turn this into a schedule for your week?"
      ].join('\n');
    }

    // Stress / motivation
    if (lower.includes('stress') || lower.includes('anxiety') || lower.includes('overwhelmed') || lower.includes('motivation')) {
      return [
        "I hear you — stress is normal, and you’re not alone. Here’s a reset you can try today:",
        "• 4-7-8 breathing for 2 minutes (inhale 4, hold 7, exhale 8)",
        "• Write down 3 wins from this week, no matter how small",
        "• Do a 20-minute easy task to regain momentum",
        "You’ve got this. Want me to plan a gentle study session for the next hour to get you moving again?"
      ].join('\n');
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

      // Include recent conversation for better continuity (last 6 messages)
      const history = messages.slice(-6).map(m => `${m.sender}: ${m.text}`).join('\n');
      const context = `Student: Chirag Sood, Attendance: ${attendance}%, Pending assignments: ${pendingCount}. History:\n${history}`;

      return await queryAI(query, context);
    } catch (error) {
      console.error('OpenAI API error:', error);
      return "I’m having trouble reaching the AI service right now. Want me to help with a rule-based plan instead? 🤖";
    }
  };

  const suggestFollowUps = (text: string): string[] => {
    const t = text.toLowerCase();
    if (t.includes('attendance')) return ["Create attendance improvement plan", "Set reminders", "See timetable tomorrow"];
    if (t.includes('assignment')) return ["Plan 45-min deep work block", "List top 3 tasks", "Show due next"];
    if (t.includes('grade') || t.includes('average')) return ["Plan revision week", "Weak topic checklist", "Practice schedule"];
    if (t.includes('time') || t.includes('schedule')) return ["Build week timetable", "Pomodoro timer tips", "Block distractions suggestions"];
    if (t.includes('stress') || t.includes('motivation')) return ["Breathing routine", "1-hour gentle study plan", "Healthy habits"];
    return ["My attendance", "Pending assignments", "Make a study plan"]; 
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

      // Add a proactive follow-up prompt at the end
      const followLine = "\n\nWould you like me to: • make a quick plan • set a reminder • check your next class?";
      const finalResponse = botResponse.endsWith("?") ? botResponse : botResponse + followLine;

      const botMessage: Message = {
        id: (Date.now() + 1).toString(),
        text: finalResponse,
        sender: 'bot',
        timestamp: new Date(),
      };

      setMessages(prev => [...prev, botMessage]);
      setQuickSuggestions(suggestFollowUps(finalResponse));
    } catch (error) {
      const errorMessage: Message = {
        id: (Date.now() + 1).toString(),
        text: "Sorry, I stumbled there. Try asking about attendance, assignments, or type ‘study plan’ — I’m here for you!",
        sender: 'bot',
        timestamp: new Date(),
      };
      setMessages(prev => [...prev, errorMessage]);
      setQuickSuggestions(["My attendance", "Pending assignments", "Study tips"]);
    } finally {
      setIsLoading(false);
    }
  };

  const handleSuggestionClick = (suggestion: string) => {
    handleSendMessage(suggestion);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSendMessage(inputValue);
    }
  };

  return (
    <Card className={`flex flex-col h-[520px] md:h-[620px] overflow-hidden ${className}`}>
      <CardHeader className="pb-3 border-b bg-gradient-to-r from-primary/10 to-accent/10">
        <CardTitle className="flex items-center justify-between">
          <span className="flex items-center gap-2">
            <Bot className="w-5 h-5 text-primary" />
            AI Study Assistant
            <Sparkles className="w-4 h-4 text-accent" />
          </span>
          <span className="flex items-center gap-2 text-xs text-muted-foreground">
            <span className="status-dot status-present" />
            Online
            <Button variant="outline" size="sm" className="ml-2" onClick={() => setMessages([initialGreeting])}>
              Clear chat
            </Button>
          </span>
        </CardTitle>
      </CardHeader>

      <CardContent className="flex-1 flex flex-col p-0 min-h-0">
        {/* Messages */}
        <ScrollArea ref={scrollAreaRef} className="flex-1 px-4 min-h-0">
          <div className="space-y-4 py-3">
            {messages.map((message) => (
              <div
                key={message.id}
                className={`flex items-start gap-3 ${message.sender === 'user' ? 'justify-end' : 'justify-start'}`}
              >
                {message.sender === 'bot' && (
                  <Avatar className="h-8 w-8">
                    <AvatarFallback className="bg-muted text-muted-foreground">
                      <Bot className="h-4 w-4" />
                    </AvatarFallback>
                  </Avatar>
                )}

                <div
                  className={`max-w-[80%] rounded-2xl px-4 py-3 shadow-sm transition-all ${
                    message.sender === 'user'
                      ? 'bg-gradient-to-br from-primary to-primary/80 text-primary-foreground'
                      : 'bg-card border'
                  }`}
                >
                  <p className="text-sm whitespace-pre-line leading-relaxed">{message.text}</p>
                  <div className={`mt-1 flex items-center gap-1 opacity-70 text-xs ${message.sender === 'user' ? 'text-primary-foreground' : 'text-muted-foreground'}`}>
                    <Clock className="w-3 h-3" />
                    <span>
                      {message.timestamp.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                    </span>
                  </div>
                </div>

                {message.sender === 'user' && (
                  <Avatar className="h-8 w-8">
                    <AvatarFallback className="bg-primary text-primary-foreground">
                      <User className="h-4 w-4" />
                    </AvatarFallback>
                  </Avatar>
                )}
              </div>
            ))}

            {isLoading && (
              <div className="flex items-start gap-3 justify-start">
                <Avatar className="h-8 w-8">
                  <AvatarFallback className="bg-muted text-muted-foreground">
                    <Bot className="h-4 w-4" />
                  </AvatarFallback>
                </Avatar>
                <div className="border bg-card rounded-2xl px-4 py-3">
                  <div className="flex items-center gap-2">
                    <div className="w-2 h-2 bg-muted-foreground/80 rounded-full animate-bounce" />
                    <div className="w-2 h-2 bg-muted-foreground/80 rounded-full animate-bounce" style={{ animationDelay: '0.1s' }} />
                    <div className="w-2 h-2 bg-muted-foreground/80 rounded-full animate-bounce" style={{ animationDelay: '0.2s' }} />
                  </div>
                </div>
              </div>
            )}
          </div>
        </ScrollArea>

        {/* Quick Suggestions */}
        <div className="px-4 py-3 border-t border-border bg-card/50">
          <div className="flex flex-wrap gap-2 mb-3">
            {quickSuggestions.map((suggestion) => (
              <Badge
                key={suggestion}
                variant="secondary"
                className="cursor-pointer hover:bg-accent hover:text-accent-foreground rounded-full px-3 py-1"
                onClick={() => handleSuggestionClick(suggestion)}
              >
                {suggestion}
              </Badge>
            ))}
          </div>

          {/* Input */}
          <div className="flex gap-2 items-end">
            <Textarea
              value={inputValue}
              onChange={(e) => setInputValue(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder="Ask about attendance, marks, timetable, or study advice..."
              disabled={isLoading}
              className="flex-1 resize-none min-h-[44px] max-h-[120px]"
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
