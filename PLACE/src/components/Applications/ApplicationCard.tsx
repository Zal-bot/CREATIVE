import React, { useState } from 'react';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { MessageSquare, User, XCircle, CheckCircle, Briefcase, DollarSign, CalendarDays, Loader2 } from 'lucide-react';
import AssignJobDialog from './AssignJobDialog';
import { jobService } from '@/services/jobService';
import { useAuth } from '@/hooks/useAuth';

interface Applicant {
  id: string;
  name: string;
  avatarUrl?: string;
  profileHeadline?: string;
}

interface Application {
  id: string;
  jobId: string;
  jobTitle: string;
  applicant: Applicant;
  applicationDate: string;
  status: 'pending' | 'shortlisted' | 'rejected' | 'hired';
  coverLetterSnippet: string;
  proposedRate?: number;
}

interface ApplicationCardProps {
  application: Application;
  onRejectApplication: (applicationId: string) => void;
  onViewProfile: (applicantId: string) => void;
  onSendMessage: (applicantId: string) => void;
  onApplicationUpdate: () => void;
}

type AssignJobFormDialogValues = {
  assignmentNotes?: string;
  deadline: string;
  termsAccepted: boolean;
};

const ApplicationCard: React.FC<ApplicationCardProps> = ({
  application,
  onRejectApplication,
  onViewProfile,
  onSendMessage,
  onApplicationUpdate,
}) => {
  const { user: creatorUser } = useAuth();
  const [isAssignDialogOpen, setIsAssignDialogOpen] = useState(false);
  const [isAssigning, setIsAssigning] = useState(false);
  const { id: applicationId, jobId, applicant, status, applicationDate, coverLetterSnippet, proposedRate, jobTitle } = application;

  const getStatusBadgeInfo = (
    currentStatus: Application['status']
  ): { variant: 'default' | 'secondary' | 'outline'; className: string } => {
    switch (currentStatus) {
      case 'hired':
        return { variant: 'default', className: 'bg-blue-600 hover:bg-blue-700 text-white dark:bg-blue-500 dark:hover:bg-blue-600' };
      case 'shortlisted':
        return { variant: 'secondary', className: 'bg-green-100 text-green-700 dark:bg-green-700 dark:text-green-100' };
      case 'pending':
        return { variant: 'outline', className: 'border-yellow-400 text-yellow-700 dark:border-yellow-500 dark:text-yellow-400' };
      case 'rejected':
        return { variant: 'outline', className: 'border-red-400 text-red-700 bg-red-50 dark:border-red-600 dark:text-red-500 dark:bg-red-900/30' };
      default:
        return { variant: 'outline', className: 'text-gray-600 dark:text-gray-400' };
    }
  };

  const statusBadgeInfo = getStatusBadgeInfo(status);

  const handleAssignAction = async (formData: AssignJobFormDialogValues) => {
    if (!creatorUser) {
      alert('Error: You must be logged in as a creator to assign jobs.');
      return;
    }
    setIsAssigning(true);
    try {
      await jobService.assignJob({
        applicationId: applicationId,
        jobId: jobId,
        assignedUserId: applicant.id,
        creatorUserId: creatorUser.id,
        assignmentNotes: formData.assignmentNotes,
        deadline: formData.deadline,
      });
      alert('Job assigned successfully!'); 
      setIsAssignDialogOpen(false);
      onApplicationUpdate();
    } catch (error) {
      alert(`Failed to assign job: ${error instanceof Error ? error.message : 'Unknown error'}`); 
    } finally {
      setIsAssigning(false);
    }
  };

  return (
    <>
      <Card className="overflow-hidden shadow-lg hover:shadow-xl transition-shadow duration-300 flex flex-col h-full bg-white dark:bg-gray-800">
        <CardHeader className="p-4 bg-gray-50 dark:bg-gray-700/50 border-b dark:border-gray-700">
          <div className="flex items-start space-x-3">
            <Avatar className="h-12 w-12 border-2 border-white dark:border-gray-600 shadow-sm">
              <AvatarImage src={applicant.avatarUrl} alt={applicant.name} />
              <AvatarFallback className="dark:bg-gray-600 dark:text-gray-300">{applicant.name.substring(0, 2).toUpperCase()}</AvatarFallback>
            </Avatar>
            <div className="flex-1">
              <CardTitle 
                className="text-lg font-semibold text-gray-800 dark:text-gray-100 hover:text-blue-600 dark:hover:text-blue-400 transition-colors cursor-pointer"
                onClick={() => onViewProfile(applicant.id)}
              >
                {applicant.name}
              </CardTitle>
              <p className="text-xs text-gray-500 dark:text-gray-400 truncate" title={applicant.profileHeadline}>
                {applicant.profileHeadline || 'No headline provided'}
              </p>
            </div>
            <Badge variant={statusBadgeInfo.variant} className={`capitalize h-fit whitespace-nowrap ${statusBadgeInfo.className}`}>
              {status.replace(/_/g, ' ')}
            </Badge>
          </div>
        </CardHeader>

        <CardContent className="p-4 flex-grow space-y-3 text-gray-700 dark:text-gray-300">
          <div className="text-sm">
            Applied for: <span className="font-medium text-gray-800 dark:text-gray-100">{jobTitle}</span>
          </div>
          
          <div>
            <h4 className="text-xs font-semibold text-gray-500 dark:text-gray-400 mb-1 uppercase tracking-wider">Cover Letter Snippet</h4>
            <p className="text-sm leading-relaxed line-clamp-3">
              {coverLetterSnippet}
            </p>
          </div>

          <div className="grid grid-cols-2 gap-3 text-sm pt-2 border-t border-gray-100 dark:border-gray-700 mt-3">
            <div className="flex items-center">
              <CalendarDays className="h-4 w-4 mr-1.5 text-gray-400 dark:text-gray-500" />
              Applied: {new Date(applicationDate).toLocaleDateString()}
            </div>
            {proposedRate !== undefined && (
              <div className="flex items-center">
                <DollarSign className="h-4 w-4 mr-1.5 text-gray-400 dark:text-gray-500" />
                Rate: ${proposedRate}/hr
              </div>
            )}
          </div>
        </CardContent>

        <CardFooter className="p-3 bg-gray-50 dark:bg-gray-700/50 border-t dark:border-gray-700">
          <div className="flex flex-wrap gap-2 w-full justify-end">
            <Button variant="outline" onClick={() => onSendMessage(applicant.id)} className="text-xs">
              <MessageSquare className="h-3.5 w-3.5 mr-1" /> Message
            </Button>
            <Button variant="outline" onClick={() => onViewProfile(applicant.id)} className="text-xs">
              <User className="h-3.5 w-3.5 mr-1" /> Profile
            </Button>
            {status !== 'hired' && status !== 'rejected' && (
              <Button 
                variant="outline" 
                onClick={() => { onRejectApplication(application.id); onApplicationUpdate(); }} 
                className="text-xs text-red-600 hover:text-red-700 border-red-300 hover:border-red-400 hover:bg-red-50 dark:text-red-400 dark:border-red-500 dark:hover:bg-red-500/20 dark:hover:text-red-300"
              >
                <XCircle className="h-3.5 w-3.5 mr-1" /> Reject
              </Button>
            )}
            {status === 'shortlisted' && (
              <Button 
                variant="default" 
                onClick={() => setIsAssignDialogOpen(true)} 
                className="text-xs bg-green-600 hover:bg-green-700 dark:bg-green-500 dark:hover:bg-green-600 text-white min-w-[100px]"
                disabled={isAssigning}
              >
                {isAssigning ? <Loader2 className="h-3.5 w-3.5 mr-1 animate-spin" /> : <CheckCircle className="h-3.5 w-3.5 mr-1" />}
                {isAssigning ? 'Assigning...' : 'Assign Job'}
              </Button>
            )}
             {status === 'pending' && (
               <Button variant="outline" onClick={() => { /* TODO: Implement Shortlist Logic */ alert('Shortlist functionality to be implemented'); }} className="text-xs">
                <Briefcase className="h-3.5 w-3.5 mr-1" /> Shortlist
              </Button>
            )}
          </div>
        </CardFooter>
      </Card>

      {isAssignDialogOpen && (
        <AssignJobDialog
          applicationId={applicationId}
          applicantName={applicant.name}
          jobTitle={jobTitle}
          open={isAssignDialogOpen}
          onOpenChange={setIsAssignDialogOpen}
          onAssignConfirm={handleAssignAction}
        />
      )}
    </>
  );
};

export default ApplicationCard;
