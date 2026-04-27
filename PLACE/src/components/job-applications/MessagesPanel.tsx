import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { MessageSquare } from 'lucide-react';

interface Message {
    id: number;
    sender: {
        name: string;
        avatar: string;
        initials: string;
    };
    snippet: string;
    timestamp: string;
    unread: boolean;
}

interface MessagesPanelProps {
    messages: Message[];
}

export default function MessagesPanel({ messages }: MessagesPanelProps) {
  return (
    <Card className="sticky top-24 bg-card/50 h-[calc(100vh-7rem)] flex flex-col">
        <CardHeader>
        <CardTitle>Messages</CardTitle>
        </CardHeader>
        <CardContent className="flex-grow flex flex-col space-y-4">
        {messages.length > 0 ? (
            messages.map((msg) => (
                <div key={msg.id} className="flex items-start gap-4 p-2 rounded-lg hover:bg-muted/50">
                    <Avatar>
                        <AvatarImage src={msg.sender.avatar} />
                        <AvatarFallback>{msg.sender.initials}</AvatarFallback>
                    </Avatar>
                    <div className="flex-1">
                        <div className="flex justify-between items-baseline">
                            <p className="font-semibold">{msg.sender.name}</p>
                            <p className="text-xs text-muted-foreground">{msg.timestamp}</p>
                        </div>
                        <p className="text-sm text-muted-foreground truncate">{msg.snippet}</p>
                    </div>
                    {msg.unread && <div className="w-2 h-2 bg-primary rounded-full self-center"></div>}
                </div>
            ))
        ) : (
            <div className="flex-grow flex flex-col items-center justify-center text-muted-foreground">
                <MessageSquare className="w-16 h-16 mb-4" />
                <h3 className="text-lg font-semibold">No Messages</h3>
                <p className="text-sm text-center">Select an application to view the conversation.</p>
            </div>
        )}
        </CardContent>
    </Card>
  )
}
