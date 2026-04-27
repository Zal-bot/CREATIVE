import { Badge } from '@/components/ui/badge';
import { Card, CardContent } from '@/components/ui/card';

interface JobDetails {
  budget: string;
  skills: string[];
  description: string;
  responsibilities: string[];
}

interface JobDetailsCardProps {
  job: JobDetails;
}

export default function JobDetailsCard({ job }: JobDetailsCardProps) {
  return (
    <Card className="mb-8 bg-card/50">
      <CardContent className="p-6">
        <p className="text-muted-foreground mb-2">Budget Range: {job.budget}</p>
        <div className="flex flex-wrap gap-2 mb-4">
          <p className="text-muted-foreground mr-2 mt-1">Skills Required:</p>
          {job.skills.map((skill) => (
            <Badge key={skill} variant="secondary">
              {skill}
            </Badge>
          ))}
        </div>
        <h3 className="font-semibold mb-2 text-lg">Description:</h3>
        <p className="text-muted-foreground mb-4">{job.description}</p>
        <h3 className="font-semibold mb-2 text-lg">Key Responsibilities:</h3>
        <ul className="list-disc list-inside text-muted-foreground space-y-1">
          {job.responsibilities.map((resp, index) => (
            <li key={index}>{resp}</li>
          ))}
        </ul>
      </CardContent>
    </Card>
  );
}
