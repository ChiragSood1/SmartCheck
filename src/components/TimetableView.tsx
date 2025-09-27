import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { getStudentTimetable } from "@/data/mockData";
import { Clock, MapPin, User } from "lucide-react";

interface TimetableViewProps {
  semester: number;
}

export const TimetableView = ({ semester }: TimetableViewProps) => {
  const timetable = getStudentTimetable(semester);
  
  const daysOfWeek = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
  const timeSlots = [
    "09:00", "09:30", "10:00", "10:30", "11:00", "11:30", 
    "12:00", "12:30", "13:00", "13:30", "14:00", "14:30", "15:00", "15:30", "16:00"
  ];

  const getTimetableForDay = (day: string) => {
    return timetable.filter(t => t.day === day).sort((a, b) => a.start_time.localeCompare(b.start_time));
  };

  const getCurrentClass = () => {
    const now = new Date();
    const currentDay = now.toLocaleDateString('en-US', { weekday: 'long' });
    const currentTime = now.toTimeString().slice(0, 5);
    
    const todayClasses = getTimetableForDay(currentDay);
    return todayClasses.find(cls => 
      currentTime >= cls.start_time && currentTime <= cls.end_time
    );
  };

  const getNextClass = () => {
    const now = new Date();
    const currentDay = now.toLocaleDateString('en-US', { weekday: 'long' });
    const currentTime = now.toTimeString().slice(0, 5);
    
    const todayClasses = getTimetableForDay(currentDay);
    const nextClass = todayClasses.find(cls => currentTime < cls.start_time);
    
    if (nextClass) return nextClass;
    
    // Find next class in upcoming days
    const currentDayIndex = daysOfWeek.indexOf(currentDay);
    for (let i = 1; i < daysOfWeek.length; i++) {
      const nextDayIndex = (currentDayIndex + i) % daysOfWeek.length;
      const nextDayClasses = getTimetableForDay(daysOfWeek[nextDayIndex]);
      if (nextDayClasses.length > 0) {
        return nextDayClasses[0];
      }
    }
    
    return null;
  };

  const currentClass = getCurrentClass();
  const nextClass = getNextClass();

  return (
    <div className="space-y-6">
      {/* Current/Next Class Info */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-lg">Current Class</CardTitle>
          </CardHeader>
          <CardContent>
            {currentClass ? (
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <h3 className="font-semibold">{currentClass.course_code}</h3>
                  <Badge variant="default">Live</Badge>
                </div>
                <p className="text-sm text-muted-foreground">{currentClass.course_name}</p>
                <div className="flex items-center gap-4 text-sm text-muted-foreground">
                  <div className="flex items-center gap-1">
                    <Clock className="w-4 h-4" />
                    {currentClass.start_time} - {currentClass.end_time}
                  </div>
                  <div className="flex items-center gap-1">
                    <MapPin className="w-4 h-4" />
                    {currentClass.room}
                  </div>
                </div>
                <div className="flex items-center gap-1 text-sm text-muted-foreground">
                  <User className="w-4 h-4" />
                  {currentClass.teacher_name}
                </div>
              </div>
            ) : (
              <div className="text-center text-muted-foreground">
                <Clock className="w-8 h-8 mx-auto mb-2 opacity-50" />
                <p>No class currently in session</p>
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-lg">Next Class</CardTitle>
          </CardHeader>
          <CardContent>
            {nextClass ? (
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <h3 className="font-semibold">{nextClass.course_code}</h3>
                  <Badge variant="outline">Upcoming</Badge>
                </div>
                <p className="text-sm text-muted-foreground">{nextClass.course_name}</p>
                <div className="flex items-center gap-4 text-sm text-muted-foreground">
                  <div className="flex items-center gap-1">
                    <Clock className="w-4 h-4" />
                    {nextClass.start_time} - {nextClass.end_time}
                  </div>
                  <div className="flex items-center gap-1">
                    <MapPin className="w-4 h-4" />
                    {nextClass.room}
                  </div>
                </div>
                <div className="flex items-center gap-1 text-sm text-muted-foreground">
                  <User className="w-4 h-4" />
                  {nextClass.teacher_name}
                </div>
              </div>
            ) : (
              <div className="text-center text-muted-foreground">
                <Clock className="w-8 h-8 mx-auto mb-2 opacity-50" />
                <p>No more classes today</p>
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Weekly Timetable */}
      <Card>
        <CardHeader>
          <CardTitle>Weekly Timetable</CardTitle>
          <CardDescription>Semester {semester} schedule</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-6">
            {daysOfWeek.map((day) => {
              const dayClasses = getTimetableForDay(day);
              
              return (
                <div key={day} className="space-y-3">
                  <h3 className="font-semibold text-lg border-b pb-2">{day}</h3>
                  {dayClasses.length === 0 ? (
                    <p className="text-muted-foreground text-sm py-4">No classes scheduled</p>
                  ) : (
                    <div className="grid gap-3">
                      {dayClasses.map((classItem) => (
                        <div
                          key={classItem.id}
                          className="flex items-center justify-between p-4 border rounded-lg bg-card hover:bg-accent/5 transition-colors"
                        >
                          <div className="flex items-center gap-4">
                            <div className="text-center min-w-[80px]">
                              <p className="font-medium">{classItem.start_time}</p>
                              <p className="text-xs text-muted-foreground">to</p>
                              <p className="font-medium">{classItem.end_time}</p>
                            </div>
                            <div className="flex-1">
                              <div className="flex items-center gap-2 mb-1">
                                <h4 className="font-semibold">{classItem.course_code}</h4>
                                <Badge variant="outline" className="text-xs">
                                  {classItem.room}
                                </Badge>
                              </div>
                              <p className="text-sm text-muted-foreground">{classItem.course_name}</p>
                              <p className="text-xs text-muted-foreground">{classItem.teacher_name}</p>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </CardContent>
      </Card>
    </div>
  );
};