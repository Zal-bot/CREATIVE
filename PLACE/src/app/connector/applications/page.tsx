import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { FileText, Clock, CheckCircle, XCircle, Search } from 'lucide-react';

export default function ApplicationsPage() {
  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">My Applications</h1>
        <div className="flex space-x-2">
          <Button variant="outline" size="sm">
            <Search className="h-4 w-4 mr-2" />
            Filter
          </Button>
        </div>
      </div>

      <div className="grid gap-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <div>
              <CardTitle className="text-lg">Video Editor Needed for YouTube Channel</CardTitle>
              <p className="text-sm text-gray-400">Applied 2 days ago</p>
            </div>
            <div className="flex items-center space-x-2">
              <span className="px-2 py-1 text-xs font-medium bg-yellow-100 text-yellow-800 rounded-full">
                <Clock className="h-3 w-3 inline mr-1" />
                In Review
              </span>
            </div>
          </CardHeader>
          <CardContent>
            <div className="flex justify-between items-center">
              <div className="space-y-1">
                <p className="text-sm">Budget: $200-500</p>
                <p className="text-sm text-gray-400">Deadline: Jun 30, 2023</p>
              </div>
              <div className="space-x-2">
                <Button variant="outline" size="sm">View Details</Button>
                <Button variant="outline" size="sm">Message</Button>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <div>
              <CardTitle className="text-lg">Social Media Video Editor</CardTitle>
              <p className="text-sm text-gray-400">Applied 1 week ago</p>
            </div>
            <div className="flex items-center space-x-2">
              <span className="px-2 py-1 text-xs font-medium bg-green-100 text-green-800 rounded-full">
                <CheckCircle className="h-3 w-3 inline mr-1" />
                Accepted
              </span>
            </div>
          </CardHeader>
          <CardContent>
            <div className="flex justify-between items-center">
              <div className="space-y-1">
                <p className="text-sm">Budget: $150-300</p>
                <p className="text-sm text-gray-400">Deadline: Jun 25, 2023</p>
              </div>
              <div className="space-x-2">
                <Button variant="outline" size="sm">View Details</Button>
                <Button variant="outline" size="sm">Message</Button>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
