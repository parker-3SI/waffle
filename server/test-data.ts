import { storage } from './storage';

/**
 * Creates test data for development purposes
 * This is only meant to be called during development
 */
export async function createTestData() {
  console.log('Creating test data...');
  
  // Create a test video for the first user in the first group
  try {
    // Get the first user
    const user = await storage.getUser(1);
    if (!user) {
      console.log('No user found to create test data');
      return;
    }
    
    // Get a group that the user is a member of
    const userGroups = await storage.getGroupsByUserId(user.id);
    if (userGroups.length === 0) {
      console.log('User is not a member of any groups');
      return;
    }
    
    const group = userGroups[0];
    
    // Get the first available prompt
    const prompts = await storage.getPrompts();
    if (prompts.length === 0) {
      console.log('No prompts available');
      return;
    }
    
    const prompt = prompts[0];
    
    // Check if the user already has test videos
    const existingVideos = await storage.getUserVideos(user.id);
    if (existingVideos.length > 0) {
      console.log(`User already has ${existingVideos.length} videos`);
      return;
    }
    
    // Create a test video
    const video = await storage.createVideo({
      userId: user.id,
      groupId: group.id,
      promptId: prompt.id,
      videoUrl: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/BigBuckBunny.mp4', // Sample video from Google
      expiresAt: null // No expiration
    });
    
    console.log('Created test video:', video);
    
    // Create another test video with a different source
    const video2 = await storage.createVideo({
      userId: user.id,
      groupId: group.id,
      promptId: prompt.id,
      videoUrl: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ElephantsDream.mp4', // Sample video from Google
      expiresAt: null // No expiration
    });
    
    console.log('Created second test video:', video2);
    
    console.log('Test data creation complete');
  } catch (error) {
    console.error('Error creating test data:', error);
  }
}