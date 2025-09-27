import { useState } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { getStudentAssignments, Assignment } from "@/data/mockData";
import { Calendar, FileText, Clock, CheckCircle, Upload, Eye } from "lucide-react";
import { format, isPast, differenceInDays } from "date-fns";

interface AssignmentViewProps {
  studentId: string;
}

export const AssignmentView = ({ studentId }: AssignmentViewProps) => {
  const [selectedAssignment, setSelectedAssignment] = useState<Assignment | null>(null);
  const [submissionText, setSubmissionText] = useState("");
  const [filter, setFilter] = useState<"all" | "pending" | "submitted" | "graded">("all");
  
  const assignments = getStudentAssignments(studentId);
  
  const filteredAssignments = filter === "all" 
    ? assignments 
    : assignments.filter(a => a.status === filter);

  const getStatusBadge = (assignment: Assignment) => {
    if (assignment.status === "graded") {
      return <Badge variant="default">Graded</Badge>;
    }
    if (assignment.status === "submitted") {
      return <Badge variant="secondary">Submitted</Badge>;
    }
    
    const dueDate = new Date(assignment.due_date);
    const today = new Date();
    const daysUntilDue = differenceInDays(dueDate, today);
    
    if (isPast(dueDate)) {
      return <Badge variant="destructive">Overdue</Badge>;
    }
    if (daysUntilDue <= 2) {
      return <Badge variant="destructive">Due Soon</Badge>;
    }
    return <Badge variant="outline">Pending</Badge>;
  };

  const getStatusIcon = (assignment: Assignment) => {
    switch (assignment.status) {
      case "graded":
        return <CheckCircle className="w-5 h-5 text-success" />;
      case "submitted":
        return <Upload className="w-5 h-5 text-primary" />;
      default:
        return <Clock className="w-5 h-5 text-warning" />;
    }
  };

  const handleSubmission = (assignmentId: string) => {
    // In a real app, this would submit to the backend
    console.log(`Submitting assignment ${assignmentId} with text:`, submissionText);
    setSubmissionText("");
    setSelectedAssignment(null);
  };

  const stats = {
    total: assignments.length,
    pending: assignments.filter(a => a.status === "pending").length,
    submitted: assignments.filter(a => a.status === "submitted").length,
    graded: assignments.filter(a => a.status === "graded").length,
    avgScore: assignments
      .filter(a => a.marks_obtained)
      .reduce((acc, a) => acc + (a.marks_obtained! / a.max_marks) * 100, 0) / 
      assignments.filter(a => a.marks_obtained).length || 0
  };

  return (
    <div className="space-y-6">
      {/* Assignment Stats */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card>
          <CardContent className="p-4">
            <div className="text-center">
              <p className="text-2xl font-bold text-primary">{stats.total}</p>
              <p className="text-sm text-muted-foreground">Total</p>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="text-center">
              <p className="text-2xl font-bold text-warning">{stats.pending}</p>
              <p className="text-sm text-muted-foreground">Pending</p>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="text-center">
              <p className="text-2xl font-bold text-success">{stats.graded}</p>
              <p className="text-sm text-muted-foreground">Graded</p>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="text-center">
              <p className="text-2xl font-bold text-accent">{Math.round(stats.avgScore)}%</p>
              <p className="text-sm text-muted-foreground">Avg Score</p>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Filter Buttons */}
      <div className="flex flex-wrap gap-2">
        {["all", "pending", "submitted", "graded"].map((filterOption) => (
          <Button
            key={filterOption}
            variant={filter === filterOption ? "default" : "outline"}
            size="sm"
            onClick={() => setFilter(filterOption as any)}
          >
            {filterOption.charAt(0).toUpperCase() + filterOption.slice(1)}
          </Button>
        ))}
      </div>

      {/* Assignments List */}
      <div className="space-y-4">
        {filteredAssignments.length === 0 ? (
          <Card>
            <CardContent className="p-8 text-center">
              <FileText className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
              <p className="text-muted-foreground">No assignments found for the selected filter.</p>
            </CardContent>
          </Card>
        ) : (
          filteredAssignments.map((assignment) => (
            <Card key={assignment.id}>
              <CardContent className="p-6">
                <div className="flex items-start justify-between">
                  <div className="flex items-start gap-4 flex-1">
                    {getStatusIcon(assignment)}
                    <div className="flex-1">
                      <div className="flex items-start justify-between mb-2">
                        <div>
                          <h3 className="font-semibold text-lg">{assignment.title}</h3>
                          <p className="text-sm text-muted-foreground">{assignment.course_name}</p>
                        </div>
                        {getStatusBadge(assignment)}
                      </div>
                      
                      <p className="text-sm text-muted-foreground mb-4">{assignment.description}</p>
                      
                      <div className="flex items-center gap-4 text-sm text-muted-foreground">
                        <div className="flex items-center gap-1">
                          <Calendar className="w-4 h-4" />
                          Due: {format(new Date(assignment.due_date), "MMM d, yyyy")}
                        </div>
                        <div>Max Marks: {assignment.max_marks}</div>
                        {assignment.marks_obtained && (
                          <div className="font-medium text-primary">
                            Score: {assignment.marks_obtained}/{assignment.max_marks} 
                            ({Math.round((assignment.marks_obtained / assignment.max_marks) * 100)}%)
                          </div>
                        )}
                      </div>

                      {assignment.feedback && (
                        <div className="mt-4 p-3 bg-muted/50 rounded-lg">
                          <p className="text-sm font-medium mb-1">Feedback:</p>
                          <p className="text-sm text-muted-foreground">{assignment.feedback}</p>
                        </div>
                      )}
                    </div>
                  </div>
                  
                  <div className="flex gap-2 ml-4">
                    <Dialog>
                      <DialogTrigger asChild>
                        <Button variant="outline" size="sm">
                          <Eye className="w-4 h-4 mr-2" />
                          View
                        </Button>
                      </DialogTrigger>
                      <DialogContent className="max-w-2xl">
                        <DialogHeader>
                          <DialogTitle>{assignment.title}</DialogTitle>
                          <DialogDescription>{assignment.course_name}</DialogDescription>
                        </DialogHeader>
                        <div className="space-y-4">
                          <div>
                            <h4 className="font-medium mb-2">Description</h4>
                            <p className="text-sm text-muted-foreground">{assignment.description}</p>
                          </div>
                          <div className="grid grid-cols-2 gap-4">
                            <div>
                              <h4 className="font-medium mb-1">Due Date</h4>
                              <p className="text-sm">{format(new Date(assignment.due_date), "PPP")}</p>
                            </div>
                            <div>
                              <h4 className="font-medium mb-1">Max Marks</h4>
                              <p className="text-sm">{assignment.max_marks}</p>
                            </div>
                          </div>
                          {assignment.status === "graded" && (
                            <div>
                              <h4 className="font-medium mb-1">Grade</h4>
                              <p className="text-sm">{assignment.marks_obtained}/{assignment.max_marks} ({Math.round((assignment.marks_obtained! / assignment.max_marks) * 100)}%)</p>
                              {assignment.feedback && (
                                <div className="mt-2">
                                  <h4 className="font-medium mb-1">Feedback</h4>
                                  <p className="text-sm text-muted-foreground">{assignment.feedback}</p>
                                </div>
                              )}
                            </div>
                          )}
                        </div>
                      </DialogContent>
                    </Dialog>

                    {assignment.status === "pending" && (
                      <Dialog>
                        <DialogTrigger asChild>
                          <Button size="sm" onClick={() => setSelectedAssignment(assignment)}>
                            <Upload className="w-4 h-4 mr-2" />
                            Submit
                          </Button>
                        </DialogTrigger>
                        <DialogContent>
                          <DialogHeader>
                            <DialogTitle>Submit Assignment</DialogTitle>
                            <DialogDescription>{assignment.title}</DialogDescription>
                          </DialogHeader>
                          <div className="space-y-4">
                            <Textarea
                              placeholder="Enter your submission text or paste your solution here..."
                              value={submissionText}
                              onChange={(e) => setSubmissionText(e.target.value)}
                              rows={8}
                            />
                          </div>
                          <DialogFooter>
                            <Button 
                              onClick={() => handleSubmission(assignment.id)}
                              disabled={!submissionText.trim()}
                            >
                              Submit Assignment
                            </Button>
                          </DialogFooter>
                        </DialogContent>
                      </Dialog>
                    )}
                  </div>
                </div>
              </CardContent>
            </Card>
          ))
        )}
      </div>
    </div>
  );
};