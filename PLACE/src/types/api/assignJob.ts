export interface AssignJobApiPayload {
  applicationId: string;
  jobId: string;
  assignedUserId: string;
  creatorUserId: string; 
  assignmentNotes?: string;
  deadline: string;
}

export interface AssignJobResult {
  message: string;
  jobId: string;
  applicationId: string;
  assignedUserId: string;
}
