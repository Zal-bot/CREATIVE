'use client';

import React, { useState, useRef, useEffect } from 'react';
import { toast } from 'sonner';
import { ArrowLeft, MessageSquare, Search, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Input } from '@/components/ui/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import JobDetailsCard from '@/components/job-applications/JobDetailsCard';
import ApplicationCard from '@/components/job-applications/ApplicationCard';
import MessagesPanel from '@/components/job-applications/MessagesPanel';

// Mock data for demonstration purposes
const jobDetails = {
  title: 'Senior Video Editor - Freelance Project',
  budget: '$3000 - $5000',
  status: 'Open',
  skills: ['Premiere', 'After Effects', 'Color Grading', 'Storytelling'],
  description:
    "We are looking for a highly skilled Senior Video Editor for an exciting freelance project. The ideal candidate will have strong creative and technical proficiency in Adobe's Creative Suite. This project involves editing a series of short promotional videos for a new tech product.",
  responsibilities: [
    'Edit raw footage into polished, engaging videos.',
    'Implement color correction and grading.',
    'Add motion graphics and visual effects as needed.',
    'Collaborate with the creative team to ensure vision alignment.',
    'Deliver final videos in various formats for web and social media.',
  ],
};

const applications = [
  {
    id: 1,
    applicant: {
      name: 'Alice Wonderland',
      title: 'Senior Video Editor',
      email: 'alice@example.com',
      avatar: '/avatars/01.png',
      initials: 'AW',
    },
    offer: '$3200',
    coverLetterPreview:
      "I'm very excited about this opportunity and believe my skills in narrative storytelling and advanced color grading make me a strong candidate. My portfolio...",
    status: 'Pending',
  },
  {
    id: 2,
    applicant: {
      name: 'Bob The Builder',
      title: 'Motion Graphics Artist',
      email: 'bob@example.com',
      avatar: '/avatars/02.png',
      initials: 'BB',
    },
    offer: '$3500',
    coverLetterPreview:
      'Can we fix it? Yes, we can! My expertise in After Effects and motion graphics, combined with a keen eye for detail, will ensure your promotional videos a...',
    status: 'Accepted',
  },
  {
    id: 3,
    applicant: {
      name: 'Charlie Brown',
      title: 'Documentary Editor',
      email: 'charlie@example.com',
      avatar: '/avatars/03.png',
      initials: 'CB',
    },
    offer: '$3000',
    coverLetterPreview:
      "Good grief! I'd love to work on this project. While my primary experience is in documentary filmmaking, I'm eager to expand into promotional content and...",
    status: 'Rejected',
  },
  {
    id: 4,
    applicant: {
      name: 'Diana Prince',
      title: 'Creative Director',
      email: 'diana@example.com',
      avatar: '/avatars/04.png',
      initials: 'DP',
    },
    offer: '$3800',
    coverLetterPreview:
      'My skills in video editing are unparalleled. I can deliver a superior product.',
    status: 'Pending',
  },
];

const messages = [
  {
    applicationId: 1,
    threads: [
      {
        id: 1,
        sender: { name: 'Alice Wonderland', avatar: '/avatars/01.png', initials: 'AW' },
        snippet: 'Just wanted to follow up on my application. Looking forward to hearing from you!',
        timestamp: '1h ago',
        unread: true,
      },
    ],
  },
  {
    applicationId: 2,
    threads: [
      {
        id: 1,
        sender: { name: 'Bob The Builder', avatar: '/avatars/02.png', initials: 'BB' },
        snippet: 'Here is the link to my extended portfolio as requested. Let me know what you think!',
        timestamp: '4h ago',
        unread: true,
      },
      {
        id: 2,
        sender: { name: 'Creator', avatar: '/avatars/creator.png', initials: 'C' },
        snippet: 'Thanks, Bob! This looks great. We will review it and get back to you shortly.',
        timestamp: '3h ago',
        unread: false,
      },
    ],
  },
  {
    applicationId: 4,
    threads: [
      {
        id: 1,
        sender: { name: 'Diana Prince', avatar: '/avatars/04.png', initials: 'DP' },
        snippet: 'I have a question regarding the project timeline. Can we discuss this?',
        timestamp: '1d ago',
        unread: false,
      },
    ],
  },
];

export default function JobApplicationsPage() {
  const [applicationsData, setApplicationsData] = useState(applications);
  const [selectedApplicationId, setSelectedApplicationId] = useState<number | null>(2); // Default to first for demo
  const [statusFilter, setStatusFilter] = useState('All');
  const [sortOrder, setSortOrder] = useState('name-asc');
  const [searchTerm, setSearchTerm] = useState('');
  const [isMessagesPanelOpen, setIsMessagesPanelOpen] = useState(false);
  const [updatingStatusId, setUpdatingStatusId] = useState<number | null>(null);

  const messagesFabRef = useRef<HTMLButtonElement>(null);
  const closeMessagesButtonRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (isMessagesPanelOpen) {
      // Focus the close button when the panel opens
      closeMessagesButtonRef.current?.focus();
    } else {
      // Return focus to the FAB when the panel closes
      messagesFabRef.current?.focus();
    }
  }, [isMessagesPanelOpen]);

  const handleApplicationSelect = (id: number) => {
    setSelectedApplicationId(id);
  };

  const handleStatusChange = (id: number, status: 'Accepted' | 'Rejected' | 'Pending') => {
    const confirmationText =
      status === 'Accepted' ? 'Are you sure you want to accept this application?' :
      status === 'Rejected' ? 'Are you sure you want to reject this application?' : '';

    if (confirmationText && !window.confirm(confirmationText)) {
      return;
    }

    setUpdatingStatusId(id);
    // Simulate API call
    setTimeout(() => {
      setApplicationsData(currentApplications =>
        currentApplications.map(app =>
          app.id === id ? { ...app, status } : app
        )
      );
      toast.success(`Application has been ${status.toLowerCase()}.`);
      setUpdatingStatusId(null);
    }, 1500);
  };

  const selectedMessages = messages.find(m => m.applicationId === selectedApplicationId)?.threads || [];

  const filteredApplications = applicationsData
    .filter(app => 
      (statusFilter === 'All' || app.status === statusFilter) &&
      (app.applicant.name.toLowerCase().includes(searchTerm.toLowerCase()))
    )
    .sort((a, b) => {
      if (sortOrder === 'name-asc') {
        return a.applicant.name.localeCompare(b.applicant.name);
      } else if (sortOrder === 'name-desc') {
        return b.applicant.name.localeCompare(a.applicant.name);
      } else if (sortOrder === 'offer-asc') {
        return parseFloat(a.offer.replace(/[^\d.-]/g, '')) - parseFloat(b.offer.replace(/[^\d.-]/g, ''));
      } else if (sortOrder === 'offer-desc') {
        return parseFloat(b.offer.replace(/[^\d.-]/g, '')) - parseFloat(a.offer.replace(/[^\d.-]/g, ''));
      }
      return 0;
    });

  return (
    <div className="min-h-screen bg-background text-foreground p-4 sm:p-6 lg:p-8">
      <div className="max-w-screen-2xl mx-auto">
        {/* Top Section */}
        <div className="mb-6">
          <Button variant="ghost" className="mb-4">
            <ArrowLeft className="mr-2 h-4 w-4" />
            Back to My Jobs
          </Button>
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between">
            <h1 className="text-2xl md:text-3xl font-bold tracking-tight">
              Manage Applications for: {jobDetails.title}
            </h1>
            <Badge className="mt-2 sm:mt-0 bg-green-500/20 text-green-400 border-green-500/30 hover:bg-green-500/30">
              {jobDetails.status}
            </Badge>
          </div>
        </div>

        {/* Main Content Area */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Left Column */}
          <div className="lg:col-span-8 xl:col-span-9 space-y-6">
            <JobDetailsCard job={jobDetails} />

            {/* Applications Section */}
            <div>
              <h2 className="text-xl font-bold mb-4">
                Applications Received ({applications.length})
              </h2>
              {/* Filter Bar */}
              <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 mb-6">
                <div className="relative w-full sm:w-auto">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground" />
                    <Input 
                    placeholder="Search by applicant name..." 
                    className="pl-10 bg-card w-full sm:w-64" 
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                  />
                </div>
                <Select value={statusFilter} onValueChange={setStatusFilter}>
                  <SelectTrigger className="w-full sm:w-[180px] bg-card">
                    <SelectValue placeholder="Filter by status" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="All">All</SelectItem>
                    <SelectItem value="Pending">Pending</SelectItem>
                    <SelectItem value="Accepted">Accepted</SelectItem>
                    <SelectItem value="Rejected">Rejected</SelectItem>
                  </SelectContent>
                </Select>
                <Select value={sortOrder} onValueChange={setSortOrder}>
                  <SelectTrigger className="w-full sm:w-[180px] bg-card">
                    <SelectValue placeholder="Sort by" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="name-asc">Name (A-Z)</SelectItem>
                    <SelectItem value="name-desc">Name (Z-A)</SelectItem>
                    <SelectItem value="offer-desc">Offer (High-Low)</SelectItem>
                    <SelectItem value="offer-asc">Offer (Low-High)</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              {/* Application Cards Grid */}
              <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
                {filteredApplications.map((app) => (
                                    <ApplicationCard 
                    key={app.id} 
                    application={app} 
                    isSelected={selectedApplicationId === app.id}
                    onSelect={handleApplicationSelect}
                    onStatusChange={handleStatusChange}
                    isUpdating={updatingStatusId === app.id}
                  />
                ))}
              </div>
            </div>
          </div>

          {/* Right Column (Messages Panel) */}
          <div className="hidden lg:block lg:col-span-4 xl:col-span-3">
                <MessagesPanel messages={selectedMessages} />
              </div>
        </div>

        {/* Mobile FAB to open messages */}
        {!isMessagesPanelOpen && (
          <div className="lg:hidden fixed bottom-6 right-6 z-40">
            <Button
              ref={messagesFabRef}
              className="rounded-full h-16 w-16 shadow-lg flex items-center justify-center"
              onClick={() => setIsMessagesPanelOpen(true)}
              aria-label="Open messages panel"
            >
              <MessageSquare className="h-8 w-8" />
            </Button>
          </div>
        )}

        {/* Mobile Messages Panel (Overlay) */}
        {isMessagesPanelOpen && (
          <div className="lg:hidden fixed inset-0 bg-background z-50 flex flex-col p-4">
            <div className="flex justify-between items-center mb-4 flex-shrink-0">
                <h2 className="text-xl font-bold">Messages</h2>
                <Button ref={closeMessagesButtonRef} variant="ghost" onClick={() => setIsMessagesPanelOpen(false)} aria-label="Close messages panel">
                    <X className="h-6 w-6" />
                </Button>
            </div>
            <div className="flex-grow overflow-y-auto">
                <MessagesPanel messages={selectedMessages} />
            </div>
          </div>
        )}

      </div>
    </div>
  );
}
