/**
 * Video Upload Component
 * 
 * @module components/video
 * @requires docs/video-components.md - For specifications on video recording & upload
 * @requires docs/prompt-system.md - For integration with prompt selection
 * @requires docs/ui-components.md - For UI styling guidelines
 * 
 * @description
 * This component handles the recording and uploading of videos for the Weekly Waffle application.
 * It supports both camera recording and file upload, and integrates with the prompt system.
 * 
 * IMPORTANT: When modifying this component, please update the corresponding 
 * documentation in docs/video-components.md to reflect any changes.
 */

import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";
import { VideoIcon, Loader2 } from "lucide-react";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useState, useEffect } from "react";
import { useQuery } from "@tanstack/react-query";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Label } from "@/components/ui/label";
import { Prompt } from "@shared/schema";

interface VideoUploadProps {
  groupId: number;
  promptId?: number | null;
}

export function VideoUpload({ groupId, promptId }: VideoUploadProps) {
  const { toast } = useToast();
  const [isUploading, setIsUploading] = useState(false);
  const [isOpen, setIsOpen] = useState(false);
  const [selectedPromptId, setSelectedPromptId] = useState<number | null>(promptId || null);
  const [videoFile, setVideoFile] = useState<File | null>(null);
  const [isRecording, setIsRecording] = useState(false);
  const [stream, setStream] = useState<MediaStream | null>(null);
  const [recorder, setRecorder] = useState<MediaRecorder | null>(null);
  const [recordedChunks, setRecordedChunks] = useState<Blob[]>([]);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);

  // Fetch available prompts for the group
  const { data: prompts, isLoading: isLoadingPrompts } = useQuery<Prompt[]>({
    queryKey: [`/api/groups/${groupId}/prompts`],
    enabled: isOpen
  });

  // Cleanup function for media resources
  const cleanupMedia = () => {
    if (stream) {
      stream.getTracks().forEach(track => track.stop());
      setStream(null);
    }
    if (recorder) {
      setRecorder(null);
    }
    if (previewUrl) {
      URL.revokeObjectURL(previewUrl);
      setPreviewUrl(null);
    }
  };

  useEffect(() => {
    return () => {
      cleanupMedia();
    };
  }, []);

  // Start recording from camera
  const startRecording = async () => {
    try {
      // Request access to the camera
      const mediaStream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: "user" }, // Use front camera for selfie-style recording
        audio: true
      });
      
      setStream(mediaStream);
      
      // Create a media recorder
      const mediaRecorder = new MediaRecorder(mediaStream);
      setRecorder(mediaRecorder);
      
      const chunks: Blob[] = [];
      mediaRecorder.ondataavailable = (e) => {
        if (e.data.size > 0) {
          chunks.push(e.data);
        }
      };
      
      mediaRecorder.onstop = () => {
        setRecordedChunks(chunks);
        const recordedBlob = new Blob(chunks, { type: 'video/webm' });
        const url = URL.createObjectURL(recordedBlob);
        setPreviewUrl(url);
        
        // Create a File from Blob
        const file = new File([recordedBlob], "weekly-waffle.webm", { 
          type: "video/webm",
          lastModified: Date.now()
        });
        setVideoFile(file);
      };
      
      // Start recording
      mediaRecorder.start();
      setIsRecording(true);
    } catch (err) {
      console.error('Error accessing media devices:', err);
      toast({ 
        title: "Camera access denied", 
        description: "Please allow camera access to record your weekly waffle",
        variant: "destructive" 
      });
    }
  };
  
  // Stop recording
  const stopRecording = () => {
    if (recorder && recorder.state !== 'inactive') {
      recorder.stop();
      setIsRecording(false);
    }
  };

  // Handle file selection
  const handleFileSelect = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      setVideoFile(file);
      setPreviewUrl(URL.createObjectURL(file));
    }
  };

  // Upload the video to the server
  const uploadVideo = async () => {
    if (!videoFile) {
      toast({
        title: "No video selected",
        description: "Please record or select a video first",
        variant: "destructive"
      });
      return;
    }

    setIsUploading(true);
    try {
      // In a real app, we would upload to a storage service
      // For now, we'll use a mock URL based on the file name
      const mockVideoUrl = `https://example.com/videos/${encodeURIComponent(videoFile.name)}`;
      
      // Upload the video metadata to our API
      await apiRequest("POST", `/api/videos`, {
        videoUrl: mockVideoUrl,
        groupId: groupId,
        promptId: selectedPromptId,
      });

      // Invalidate queries to refresh the videos list
      queryClient.invalidateQueries({ queryKey: [`/api/videos/group/${groupId}`] });
      
      toast({ 
        title: "Video uploaded successfully",
        description: "Your weekly waffle has been shared with the group" 
      });
      
      // Close the dialog and clean up
      setIsOpen(false);
      cleanupMedia();
      setVideoFile(null);
    } catch (error) {
      console.error('Upload error:', error);
      toast({ 
        title: "Failed to upload video", 
        description: "Please try again",
        variant: "destructive" 
      });
    } finally {
      setIsUploading(false);
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={setIsOpen}>
      <DialogTrigger asChild>
        <Button className="w-full text-xs h-8 px-2.5" onClick={() => setIsOpen(true)}>
          <VideoIcon className="mr-1.5 h-3.5 w-3.5" />
          <span>Record Waffle</span>
        </Button>
      </DialogTrigger>
      
      <DialogContent className="w-[calc(100%-2rem)] max-w-md mx-auto">
        <DialogHeader className="pb-2">
          <DialogTitle className="text-base">Share Your Weekly Waffle</DialogTitle>
        </DialogHeader>
        
        <div className="space-y-3 mt-2">
          {/* Prompt selection */}
          <div className="space-y-1.5">
            <Label htmlFor="prompt" className="text-xs">Choose a prompt (optional)</Label>
            <Select 
              value={selectedPromptId?.toString() || ""} 
              onValueChange={(val) => setSelectedPromptId(val ? parseInt(val) : null)}
            >
              <SelectTrigger id="prompt" className="h-8 text-xs">
                <SelectValue placeholder="Select a prompt" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="" className="text-xs">No prompt</SelectItem>
                {isLoadingPrompts ? (
                  <SelectItem value="" disabled className="text-xs">
                    <Loader2 className="h-3 w-3 animate-spin mr-1" />
                    Loading prompts...
                  </SelectItem>
                ) : (
                  prompts?.map(prompt => (
                    <SelectItem key={prompt.id} value={prompt.id.toString()} className="text-xs">
                      {prompt.name}
                    </SelectItem>
                  ))
                )}
              </SelectContent>
            </Select>
          </div>
          
          {/* Video preview */}
          <div className="rounded-md bg-muted aspect-video flex items-center justify-center overflow-hidden border">
            {previewUrl ? (
              <video 
                src={previewUrl} 
                controls 
                className="w-full h-full object-cover"
                playsInline
              />
            ) : (
              <div className="text-center p-4">
                {isRecording ? (
                  <div className="flex flex-col items-center">
                    <div className="animate-pulse text-red-500 mb-2 text-xs">
                      ● Recording
                    </div>
                    <Button 
                      variant="destructive" 
                      onClick={stopRecording}
                      size="sm"
                      className="text-xs h-8"
                    >
                      Stop Recording
                    </Button>
                  </div>
                ) : (
                  <p className="text-muted-foreground text-xs">
                    Record or upload your weekly update
                  </p>
                )}
              </div>
            )}
          </div>
          
          {/* Controls */}
          <div className="flex gap-2 justify-center">
            {!isRecording && !previewUrl && (
              <>
                <Button 
                  variant="secondary" 
                  onClick={startRecording}
                  disabled={isUploading}
                  size="sm"
                  className="text-xs h-8"
                >
                  <VideoIcon className="mr-1.5 h-3.5 w-3.5" />
                  Record
                </Button>
                
                <Button
                  variant="outline"
                  disabled={isUploading}
                  size="sm"
                  className="text-xs h-8"
                >
                  <label className="flex items-center cursor-pointer">
                    <span>Upload</span>
                    <input
                      type="file"
                      accept="video/*"
                      className="hidden"
                      onChange={handleFileSelect}
                      disabled={isUploading}
                    />
                  </label>
                </Button>
              </>
            )}
            
            {previewUrl && (
              <>
                <Button
                  variant="outline"
                  onClick={() => {
                    cleanupMedia();
                    setVideoFile(null);
                    setPreviewUrl(null);
                  }}
                  disabled={isUploading}
                  size="sm"
                  className="text-xs h-8"
                >
                  Discard
                </Button>
                
                <Button
                  onClick={uploadVideo}
                  disabled={isUploading}
                  size="sm"
                  className="text-xs h-8"
                >
                  {isUploading ? (
                    <>
                      <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" />
                      Uploading...
                    </>
                  ) : (
                    "Share Video"
                  )}
                </Button>
              </>
            )}
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
