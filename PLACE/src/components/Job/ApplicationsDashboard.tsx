"use client";

import React, { useState, useEffect } from "react";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Separator } from "@/components/ui/separator";
import { Badge } from "@/components/ui/badge";
import { toast } from "@/components/ui/sonner";
import { Check, ChevronDown, Clock, FileText, MoreHorizontal, User, X } from "lucide-react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";

// Types
interface Applicant {
  id: string;
  name: string;
  email: string;
  phone: string;
  avatar?: string;
  appliedDate: string;
  status: "pending" | "reviewing" | "interviewed" | "offered" | "rejected";
  resume?: string;
  coverLetter?: string;
  position: string;
}

interface ApplicationsDashboardProps {
  jobId?: string;
  initialApplications?: Applicant[];
}

// Utility function to format date
const formatDate = (dateString: string): string => {
  const date = new Date(dateString);
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  }).format(date);
};

// Status badge component
const StatusBadge = ({ status }: { status: Applicant["status"] }) => {
  const statusConfig = {
    pending: { label: "Pending", variant: "secondary" },
    reviewing: { label: "Reviewing", variant: "default" },
    interviewed: { label: "Interviewed", variant: "info" },
    offered: { label: "Offered", variant: "success" },
    rejected: { label: "Rejected", variant: "destructive" },
  };

  const config = statusConfig[status];
  
  return (
    <Badge variant={config.variant as any}>{config.label}</Badge>
  );
};

// Main component
const ApplicationsDashboard: React.FC<ApplicationsDashboardProps> = ({ initialApplications = [] }) => {
  const [applications, setApplications] = useState<Applicant[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // --- Fetch live data or simulate fetch (no mock data) ---
  useEffect(() => {
    const fetchApplications = async () => {
      setIsLoading(true);
      setError(null);
      try {
        // TODO: Replace this with a real API call to fetch applications for the job
        // For now, simulate an empty fetch (no mock data)
        await new Promise(resolve => setTimeout(resolve, 1000));
        setApplications(initialApplications); // Expecting real data via props or API
      } catch (err) {
        setError("Failed to load applications. Please try again later.");
        setApplications([]);
        toast.error("Failed to load applications");
      } finally {
        setIsLoading(false);
      }
    };
    fetchApplications();
  }, [initialApplications]);

  const updateApplicationStatus = (id: string, newStatus: Applicant["status"]) => {
    setApplications(prevApplications => 
      prevApplications.map(app => 
        app.id === id ? { ...app, status: newStatus } : app
      )
    );
    
    const applicant = applications.find(app => app.id === id);
    toast.success(`${applicant?.name}'s application status updated to ${newStatus}`);
  };

  const assignToTeamMember = (id: string, teamMember: string) => {
    // In a real app, this would update the assignment in the database
    toast.success(`Application assigned to ${teamMember}`);
  };

  if (isLoading) {
    return (
      <div className="container mx-auto px-4 py-6 space-y-4">
        <h1 className="text-2xl font-bold">Job Applications</h1>
        {/* Responsive grid for loading skeletons */}
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
          {[1, 2, 3, 4, 5].map((i) => (
            <Card key={i} className="animate-pulse">
              <CardHeader className="bg-muted/30 h-24"></CardHeader>
              <CardContent className="pt-4">
                <div className="h-4 bg-muted rounded w-3/4 mb-2"></div>
                <div className="h-4 bg-muted rounded w-1/2 mb-2"></div>
                <div className="h-4 bg-muted rounded w-2/3"></div>
              </CardContent>
              <CardFooter className="bg-muted/30 h-12"></CardFooter>
            </Card>
          ))}
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="container mx-auto px-4 py-6">
        <Card className="border-destructive">
          <CardHeader>
            <CardTitle className="text-destructive flex items-center">
              <X className="mr-2 h-5 w-5" />
              Error Loading Applications
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p>{error}</p>
          </CardContent>
          <CardFooter>
            <Button onClick={() => window.location.reload()}>
              Try Again
            </Button>
          </CardFooter>
        </Card>
      </div>
    );
  }

  return (
    <div className="container mx-auto px-4 py-6 space-y-6">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <h1 className="text-2xl font-bold">Job Applications</h1>
        <div className="flex gap-2">
          <Button variant="outline" size="sm">
            Filter
            <ChevronDown className="ml-2 h-4 w-4" />
          </Button>
          <Button size="sm">
            New Job Posting
          </Button>
        </div>
      </div>
      {/* Responsive grid layout for application cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
        {applications.map((application) => (
          <Card key={application.id} className="overflow-hidden">
            <CardHeader className="pb-2">
              <div className="flex justify-between items-start">
                <div className="flex items-center gap-3">
                  <Avatar>
                    <AvatarImage src={application.avatar} />
                    <AvatarFallback>{application.name.charAt(0)}{application.name.split(' ')[1]?.charAt(0)}</AvatarFallback>
                  </Avatar>
                  <div>
                    <CardTitle className="text-base">{application.name}</CardTitle>
                    <CardDescription className="text-xs">
                      {application.position}
                    </CardDescription>
                  </div>
                </div>
                <StatusBadge status={application.status} />
              </div>
            </CardHeader>
            <CardContent className="pb-2 space-y-3">
              <div className="text-sm space-y-1">
                <div className="flex items-center text-muted-foreground">
                  <Clock className="mr-2 h-3.5 w-3.5" />
                  <span>Applied {formatDate(application.appliedDate)}</span>
                </div>
                <div className="flex items-center text-muted-foreground">
                  <User className="mr-2 h-3.5 w-3.5" />
                  <span>{application.email}</span>
                </div>
                {application.resume && (
                  <div className="flex items-center text-muted-foreground">
                    <FileText className="mr-2 h-3.5 w-3.5" />
                    <span>Resume available</span>
                  </div>
                )}
              </div>
              <Separator />
            </CardContent>
            <CardFooter className="flex justify-between pt-2">
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="outline" size="sm">
                    Update Status
                    <ChevronDown className="ml-2 h-4 w-4" />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="start">
                  <DropdownMenuItem onClick={() => updateApplicationStatus(application.id, "pending")}>\
                    Pending
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={() => updateApplicationStatus(application.id, "reviewing")}>\
                    Reviewing
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={() => updateApplicationStatus(application.id, "interviewed")}>\
                    Interviewed
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={() => updateApplicationStatus(application.id, "offered")}>\
                    Offer Job
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={() => updateApplicationStatus(application.id, "rejected")}>\
                    Reject
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
              
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="ghost" size="icon">
                    <MoreHorizontal className="h-4 w-4" />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end">
                  <DropdownMenuItem onClick={() => assignToTeamMember(application.id, "Alex")}>\
                    Assign to Alex
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={() => assignToTeamMember(application.id, "Taylor")}>\
                    Assign to Taylor
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={() => assignToTeamMember(application.id, "Jordan")}>\
                    Assign to Jordan
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={() => window.open(`mailto:${application.email}`)}>
                    Email Candidate
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={() => toast.success("Application details opened")}>\
                    View Full Details
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </CardFooter>
          </Card>
        ))}
      </div>
      {applications.length === 0 && (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-10">
            <div className="rounded-full bg-muted p-3 mb-4">
              <FileText className="h-6 w-6 text-muted-foreground" />
            </div>
            <h3 className="text-lg font-medium">No applications yet</h3>
            <p className="text-sm text-muted-foreground text-center mt-2 mb-4">
              When candidates apply for your job postings, they'll appear here.
            </p>
            <Button>Create a Job Posting</Button>
          </CardContent>
        </Card>
      )}
    </div>
  );
};

// Usage example
export default function ApplicationsDashboardPage() {
  return <ApplicationsDashboard />;
}

export { ApplicationsDashboard }; 