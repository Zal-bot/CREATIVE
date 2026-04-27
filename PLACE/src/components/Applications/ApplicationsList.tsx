import React, { useState, useEffect, useMemo } from 'react';
import { useAuth } from '@/hooks/useAuth'; // Assuming useAuth hook path
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Button } from '@/components/ui/button';
import { Search, ListFilter, Loader2, AlertTriangle, Inbox } from 'lucide-react';
import AssignJobDialog, { AssignJobFormValues } from './AssignJobDialog';

// Define TypeScript types for Application and Applicant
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

interface ApplicationsListProps {
  jobId?: string; // Optional: If provided, list applications for a specific job
  // Add other props as needed, e.g., for creator view vs. connector view
}

// Mock API function - replace with actual API call
const fetchApplications = async (jobId?: string, filters?: any): Promise<Application[]> => {

  return new Promise((resolve) => {
    setTimeout(() => {
      // Sample data
      const sampleApplications: Application[] = [
        {
          id: 'app1',
          jobId: 'job1',
          jobTitle: 'Senior Frontend Developer',
          applicant: {
            id: 'user1',
            name: 'Alice Wonderland',
            avatarUrl: 'https://randomuser.me/api/portraits/women/1.jpg',
            profileHeadline: 'Experienced React Developer',
          },
          applicationDate: new Date(Date.now() - 86400000 * 2).toISOString(), // 2 days ago
          status: 'shortlisted',
          coverLetterSnippet: 'Excited about the opportunity to contribute my skills in React and Next.js...',
          proposedRate: 75,
        },
        {
          id: 'app2',
          jobId: 'job1',
          jobTitle: 'Senior Frontend Developer',
          applicant: {
            id: 'user2',
            name: 'Bob The Builder',
            avatarUrl: 'https://randomuser.me/api/portraits/men/1.jpg',
            profileHeadline: 'Full-Stack Engineer | MERN Stack Expert',
          },
          applicationDate: new Date(Date.now() - 86400000 * 1).toISOString(), // 1 day ago
          status: 'pending',
          coverLetterSnippet: 'I have extensive experience building scalable web applications and believe I am a great fit...',
          proposedRate: 80,
        },
        {
          id: 'app3',
          jobId: 'job2',
          jobTitle: 'UX/UI Designer',
          applicant: {
            id: 'user3',
            name: 'Carol Danvers',
            avatarUrl: 'https://randomuser.me/api/portraits/women/2.jpg',
            profileHeadline: 'Creative UX Designer with a passion for user-centric solutions',
          },
          applicationDate: new Date(Date.now() - 86400000 * 5).toISOString(), // 5 days ago
          status: 'rejected',
          coverLetterSnippet: 'My portfolio showcases a range of projects that align well with your company\'s vision...',
        },
      ];
      resolve(jobId ? sampleApplications.filter(app => app.jobId === jobId) : sampleApplications);
    }, 1000);
  });
};

const ApplicationsList: React.FC<ApplicationsListProps> = ({ jobId }) => {
  const [applications, setApplications] = useState<Application[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState<string>('');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [sortBy, setSortBy] = useState<string>('applicationDate_desc');
  const [isAssignDialogOpen, setIsAssignDialogOpen] = useState<boolean>(false);
  const [selectedApplicationForAssignment, setSelectedApplicationForAssignment] = useState<Application | null>(null);
  const { session } = useAuth(); // Get session from useAuth


  const handleOpenAssignDialog = (application: Application) => {
    setSelectedApplicationForAssignment(application);
    setIsAssignDialogOpen(true);
  };

  const handleAssignJobConfirm = async (values: AssignJobFormValues) => {
    if (!selectedApplicationForAssignment) {
      /* TODO: S28 — replace with structured logger */
      setIsAssignDialogOpen(false); 
      return;
    }



    setIsLoading(true); 
    try {
      if (!session?.access_token) {
        throw new Error('No active session. Please log in.');
      }

      const API_ENDPOINT = `${process.env.NEXT_PUBLIC_SUPABASE_FUNCTIONS_URL}/assign-job`;

      const response = await fetch(API_ENDPOINT, { 
        method: 'POST', 
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${session.access_token}`,
        }, 
        body: JSON.stringify({ 
          application_id: selectedApplicationForAssignment.id, 
          connector_id: selectedApplicationForAssignment.applicant.id, 
          job_id: selectedApplicationForAssignment.jobId,
          notes: values.assignmentNotes, // Sent, but current backend might ignore
          deadline: values.deadline      // Sent, but current backend might ignore
        })
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({ error: 'Failed to assign job and parse error response.' }));
        throw new Error(errorData.error || `Server error: ${response.status}`);
      }

      // const result = await response.json(); // If you need to use the result


      setApplications(prevApplications =>
        prevApplications.map(app =>
          app.id === selectedApplicationForAssignment.id
            ? { ...app, status: 'hired' } // Update status to 'hired'
            : app
        )
      );

      // alert(`Job "${selectedApplicationForAssignment.jobTitle}" assigned to ${selectedApplicationForAssignment.applicant.name}`); // Or use a toast
    } catch (error) {
      /* TODO: S28 — replace with structured logger */
      // alert('Failed to assign job. Please try again.'); // Or use a toast
      setError('Failed to assign job. Please try again.'); // Display error in the list component for now
    } finally {
      setIsLoading(false);
      setIsAssignDialogOpen(false);
      setSelectedApplicationForAssignment(null);
    }
  };

  useEffect(() => {
    const loadApplications = async () => {
      setIsLoading(true);
      setError(null);
      try {
        const fetchedApplications = await fetchApplications(jobId, { 
          search: searchTerm, 
          status: statusFilter, 
          sort: sortBy 
        });
        setApplications(fetchedApplications);
      } catch (err) {
        setError('Failed to fetch applications. Please try again.');
        /* TODO: S28 — replace with structured logger */
      }
      setIsLoading(false);
    };

    loadApplications();
  }, [jobId, searchTerm, statusFilter, sortBy]);

  const filteredAndSortedApplications = useMemo(() => {
    let apps = [...applications];
    // Client-side filtering (if API doesn't support all filters yet)
    if (searchTerm) {
      apps = apps.filter(app => 
        app.applicant.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        app.jobTitle.toLowerCase().includes(searchTerm.toLowerCase())
      );
    }
    if (statusFilter !== 'all') {
      apps = apps.filter(app => app.status === statusFilter);
    }

    // Sorting
    apps.sort((a, b) => {
      const [field, order] = sortBy.split('_');
      let comparison = 0;
      if (field === 'applicationDate') {
        comparison = new Date(a.applicationDate).getTime() - new Date(b.applicationDate).getTime();
      } else if (field === 'applicantName') {
        comparison = a.applicant.name.localeCompare(b.applicant.name);
      } else if (field === 'proposedRate' && a.proposedRate && b.proposedRate) {
        comparison = a.proposedRate - b.proposedRate;
      }
      return order === 'asc' ? comparison : -comparison;
    });

    return apps;
  }, [applications, searchTerm, statusFilter, sortBy]);

  return (
    <div className="space-y-6 p-4 md:p-6 bg-gray-50 min-h-screen">
      <header className="mb-6">
        <h1 className="text-2xl md:text-3xl font-bold tracking-tight text-gray-800">
          {jobId ? `Applications for ${applications[0]?.jobTitle || 'Job'}` : 'All Applications'}
        </h1>
        <p className="text-sm text-gray-600 mt-1">
          View and manage job applications.
        </p>
      </header>

      {/* Filters and Search Bar */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6 p-4 bg-white rounded-lg shadow">
        <div className="md:col-span-1 relative flex items-center">
          <Search className="absolute left-3 h-4 w-4 text-gray-400 pointer-events-none" />
          <Input
            type="text"
            placeholder="Search by applicant or job..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-10"
          />
        </div>
        <div className="md:col-span-1">
          <Select value={statusFilter} onValueChange={setStatusFilter}>
            <SelectTrigger className="w-full">
              <SelectValue placeholder="Filter by status" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Statuses</SelectItem>
              <SelectItem value="pending">Pending</SelectItem>
              <SelectItem value="shortlisted">Shortlisted</SelectItem>
              <SelectItem value="hired">Hired</SelectItem>
              <SelectItem value="rejected">Rejected</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <div className="md:col-span-1">
          <Select value={sortBy} onValueChange={setSortBy}>
            <SelectTrigger className="w-full">
              <SelectValue placeholder="Sort by" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="applicationDate_desc">Newest First</SelectItem>
              <SelectItem value="applicationDate_asc">Oldest First</SelectItem>
              <SelectItem value="applicantName_asc">Applicant Name (A-Z)</SelectItem>
              <SelectItem value="applicantName_desc">Applicant Name (Z-A)</SelectItem>
              <SelectItem value="proposedRate_asc">Rate (Low to High)</SelectItem>
              <SelectItem value="proposedRate_desc">Rate (High to Low)</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      {/* Loading State */}
      {isLoading && (
        <div className="flex flex-col items-center justify-center text-center p-10">
          <Loader2 className="h-12 w-12 animate-spin text-blue-600 mb-4" />
          <p className="text-lg font-semibold text-gray-700">Loading Applications...</p>
          <p className="text-sm text-gray-500">Please wait a moment.</p>
        </div>
      )}

      {/* Error State */}
      {!isLoading && error && (
        <div className="flex flex-col items-center justify-center text-center p-10 bg-red-50 border border-red-200 rounded-lg">
          <AlertTriangle className="h-12 w-12 text-red-500 mb-4" />
          <p className="text-lg font-semibold text-red-700">Error Loading Applications</p>
          <p className="text-sm text-red-600 mb-4">{error}</p>
          <Button onClick={() => { /* Implement retry logic */ }} variant="outline" className="text-red-700 border-red-500 hover:bg-red-50">
            Try Again
          </Button>
        </div>
      )}

      {/* Empty State */}
      {!isLoading && !error && filteredAndSortedApplications.length === 0 && (
        <div className="flex flex-col items-center justify-center text-center p-10 bg-white rounded-lg shadow">
          <Inbox className="h-16 w-16 text-gray-400 mb-6" />
          <p className="text-xl font-semibold text-gray-700 mb-2">No Applications Found</p>
          <p className="text-sm text-gray-500">
            There are no applications matching your current filters.
            {jobId && ' This job has no applications yet.'}
          </p>
        </div>
      )}

      {/* Applications Grid/List - Placeholder for ApplicationCard */}
      {!isLoading && !error && filteredAndSortedApplications.length > 0 && (
        <div className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 gap-6">
          {filteredAndSortedApplications.map((app) => (
            <div key={app.id} className="bg-white p-6 rounded-lg shadow-lg hover:shadow-xl transition-shadow duration-300">
              <div className="flex items-center mb-4">
                {app.applicant.avatarUrl && (
                  <img 
                    src={app.applicant.avatarUrl} 
                    alt={app.applicant.name} 
                    className="h-12 w-12 rounded-full mr-4 object-cover border-2 border-gray-200"
                  />
                )}
                <div>
                  <h3 className="text-lg font-semibold text-gray-800">{app.applicant.name}</h3>
                  <p className="text-xs text-gray-500 truncate">{app.applicant.profileHeadline}</p>
                </div>
              </div>
              {!jobId && <p className="text-sm font-medium text-blue-600 mb-1">Applied for: {app.jobTitle}</p>}
              <p className="text-sm text-gray-600 mb-3 leading-relaxed line-clamp-3">
                {app.coverLetterSnippet}
              </p>
              <div className="flex justify-between items-center text-xs text-gray-500 mb-3">
                <span>Applied: {new Date(app.applicationDate).toLocaleDateString()}</span>
                {app.proposedRate && <span>Rate: ${app.proposedRate}/hr</span>}
              </div>
              <div className="flex justify-between items-center">
                <span className={`px-2 py-1 text-xs font-semibold rounded-full capitalize
                  ${app.status === 'shortlisted' ? 'bg-green-100 text-green-700' :
                    app.status === 'rejected' ? 'bg-red-100 text-red-700' :
                    app.status === 'hired' ? 'bg-blue-100 text-blue-700' :
                    'bg-yellow-100 text-yellow-700'}`}
                >
                  {app.status}
                </span>
                <Button variant="outline" className="text-xs">
                  View Application
                </Button>
                <Button 
                  variant="default" 
                  className="text-xs ml-2"
                  onClick={() => handleOpenAssignDialog(app)}
                  disabled={app.status === 'hired' || isLoading} // Disable if already hired or global loading
                >
                  {app.status === 'hired' ? 'Assigned' : 'Assign Job'}
                </Button>
              </div>
            </div>
          ))}
        </div>
      )}

      {selectedApplicationForAssignment && (
        <AssignJobDialog
          open={isAssignDialogOpen}
          onOpenChange={setIsAssignDialogOpen}
          jobTitle={selectedApplicationForAssignment.jobTitle}
          applicantName={selectedApplicationForAssignment.applicant.name}
          applicationId={selectedApplicationForAssignment.id} 
          onAssignConfirm={handleAssignJobConfirm}
        />
      )}
    </div>
  );
};

export default ApplicationsList;
