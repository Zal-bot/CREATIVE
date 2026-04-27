import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { User, Mail, Briefcase, Star, Clock, FileText, Edit } from 'lucide-react';

export default function ConnectorProfile() {
  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-2xl font-bold">My Profile</h1>
          <p className="text-gray-400">Manage your profile and account settings</p>
        </div>
        <Button>
          <Edit className="h-4 w-4 mr-2" />
          Edit Profile
        </Button>
      </div>

      <div className="grid gap-6 md:grid-cols-3">
        {/* Profile Card */}
        <div className="md:col-span-1">
          <Card>
            <CardContent className="pt-6">
              <div className="flex flex-col items-center text-center space-y-4">
                <div className="relative">
                  <div className="h-24 w-24 rounded-full bg-gray-200 flex items-center justify-center">
                    <User className="h-12 w-12 text-gray-400" />
                  </div>
                  <div className="absolute bottom-0 right-0 bg-green-500 rounded-full p-1">
                    <div className="h-6 w-6 rounded-full bg-white flex items-center justify-center">
                      <Edit className="h-3 w-3 text-green-500" />
                    </div>
                  </div>
                </div>
                <div>
                  <h3 className="text-lg font-semibold">Alex Johnson</h3>
                  <p className="text-sm text-gray-500">Video Editor</p>
                </div>
                <div className="flex items-center space-x-2">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <Star key={star} className="h-4 w-4 text-yellow-400 fill-current" />
                  ))}
                  <span className="text-sm font-medium">4.8</span>
                </div>
              </div>

              <div className="mt-6 space-y-4">
                <div className="flex items-center">
                  <Mail className="h-4 w-4 text-gray-400 mr-2" />
                  <span className="text-sm">alex.johnson@example.com</span>
                </div>
                <div className="flex items-center">
                  <Briefcase className="h-4 w-4 text-gray-400 mr-2" />
                  <span className="text-sm">5 years experience</span>
                </div>
                <div className="flex items-center">
                  <Clock className="h-4 w-4 text-gray-400 mr-2" />
                  <span className="text-sm">Member since 2020</span>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Stats and About */}
        <div className="md:col-span-2 space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Statistics</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-2 gap-4">
                <div className="border rounded-lg p-4">
                  <div className="text-2xl font-bold">42</div>
                  <p className="text-sm text-gray-500">Projects Completed</p>
                </div>
                <div className="border rounded-lg p-4">
                  <div className="text-2xl font-bold">98%</div>
                  <p className="text-sm text-gray-500">On Time Delivery</p>
                </div>
                <div className="border rounded-lg p-4">
                  <div className="text-2xl font-bold">4.8</div>
                  <p className="text-sm text-gray-500">Average Rating</p>
                </div>
                <div className="border rounded-lg p-4">
                  <div className="text-2xl font-bold">38</div>
                  <p className="text-sm text-gray-500">Repeat Clients</p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>About Me</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-gray-600 dark:text-gray-300 mb-4">
                Professional video editor with 5+ years of experience creating engaging content for various platforms. 
                Specialized in YouTube content, commercials, and social media videos. Passionate about storytelling 
                through visual media and always eager to take on new creative challenges.
              </p>
              <div className="space-y-2">
                <h4 className="font-medium">Skills</h4>
                <div className="flex flex-wrap gap-2">
                  {['Video Editing', 'Motion Graphics', 'Color Grading', 'Audio Mixing', 'Visual Effects', 'Storyboarding'].map((skill) => (
                    <span key={skill} className="px-3 py-1 bg-gray-100 dark:bg-gray-800 rounded-full text-sm">
                      {skill}
                    </span>
                  ))}
                </div>
              </div>
              <div className="mt-4 space-y-2">
                <h4 className="font-medium">Portfolio</h4>
                <div className="flex items-center text-blue-600 dark:text-blue-400">
                  <FileText className="h-4 w-4 mr-2" />
                  <a href="#" className="text-sm hover:underline">View my portfolio</a>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
