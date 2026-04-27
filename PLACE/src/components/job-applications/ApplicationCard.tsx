import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import clsx from 'clsx';
import { Loader2 } from 'lucide-react';

interface ApplicationCardProps {
  application: {
    id: number;
    applicant: {
      name: string;
      title: string;
      email: string;
      avatar: string;
      initials: string;
    };
    offer: string;
    coverLetterPreview: string;
    status: string;
  };
  isSelected: boolean;
  onSelect: (id: number) => void;
  onStatusChange: (id: number, status: 'Accepted' | 'Rejected' | 'Pending') => void;
  isUpdating?: boolean;
}

export default function ApplicationCard({ application, isSelected, onSelect, onStatusChange, isUpdating }: ApplicationCardProps) {
    const statusColors: { [key: string]: string } = {
        Pending: 'bg-yellow-500/20 text-yellow-400 border-yellow-500/30',
        Accepted: 'bg-green-500/20 text-green-400 border-green-500/30',
        Rejected: 'bg-red-500/20 text-red-400 border-red-500/30',
    };

    return (
        <Card 
            className={clsx(
                'text-left cursor-pointer transition-all duration-200 hover:shadow-lg hover:border-primary/50 focus:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 rounded-lg',
                {
                    'border-primary/80 shadow-lg': isSelected,
                    'border-transparent': !isSelected
                }
            )}
            onClick={() => onSelect(application.id)}
            onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    onSelect(application.id);
                }
            }}
            role="button"
            tabIndex={0}
        >
            <CardHeader className="flex flex-row items-center gap-4 p-4">
                <Avatar>
                    <AvatarImage src={application.applicant.avatar} />
                    <AvatarFallback>{application.applicant.initials}</AvatarFallback>
                </Avatar>
                <div className="flex-1">
                    <p className="font-semibold">{application.applicant.name}</p>
                    <p className="text-sm text-muted-foreground">{application.applicant.title}</p>
                    <p className="text-sm text-muted-foreground">{application.applicant.email}</p>
                </div>
                <Badge variant="outline" className={statusColors[application.status]}>
                    {application.status}
                </Badge>
            </CardHeader>
            <CardContent className="p-4 pt-0">
                <p className="text-muted-foreground mb-2">
                    Proposed Offer: <span className="font-bold text-foreground">{application.offer}</span>
                </p>
                <p className="text-sm text-muted-foreground line-clamp-2">
                    {application.coverLetterPreview}
                </p>
                                <div className="flex justify-end gap-2 mt-4">
                                        <Button 
                        className="bg-green-600 hover:bg-green-700 text-white h-8 px-3 text-xs flex items-center gap-2"
                        onClick={(e) => { e.stopPropagation(); onStatusChange(application.id, 'Accepted'); }}
                        disabled={isUpdating}
                    >
                        {isUpdating ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
                        Accept
                    </Button>
                                        <Button 
                        variant="outline" 
                        className="border-red-500/50 text-red-400 hover:bg-red-500/20 hover:text-red-300 h-8 px-3 text-xs flex items-center gap-2"
                        onClick={(e) => { e.stopPropagation(); onStatusChange(application.id, 'Rejected'); }}
                        disabled={isUpdating}
                    >
                        {isUpdating ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
                        Reject
                    </Button>
                                        <Button 
                        variant="outline" 
                        className="h-8 px-3 text-xs flex items-center gap-2"
                        onClick={(e) => { e.stopPropagation(); onStatusChange(application.id, 'Pending'); }}
                        disabled={isUpdating}
                    >
                        {isUpdating ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
                        Set to Pending
                    </Button>
                </div>
            </CardContent>
        </Card>
    );
}
