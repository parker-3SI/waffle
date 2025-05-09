import { db } from './db';
import { videos, comments, commentLikes, groupMembers, groups, users } from '../shared/schema';
import { eq, ne } from 'drizzle-orm';
import * as fs from 'fs';
import * as path from 'path';

/**
 * This script removes all test data from the database while preserving the database structure.
 * It's specifically designed for cleaning up before deployment.
 */
async function cleanDatabase() {
  console.log('Starting database cleanup...');

  // Keep only the main "Sharkhips" user and remove the rest
  console.log('Removing test comments and comment likes...');
  await db.delete(commentLikes);
  await db.delete(comments);
  
  console.log('Removing test videos...');
  await db.delete(videos);
  
  console.log('Removing test group memberships...');
  await db.delete(groupMembers);
  
  console.log('Removing test groups...');
  await db.delete(groups);
  
  console.log('Removing test users except for Sharkhips...');
  await db.delete(users).where(ne(users.username, 'Sharkhips'));
  
  // Also clean up test video files
  cleanVideoFiles();
  
  console.log('Database cleanup complete!');
}

/**
 * Cleans up test video files from the uploads directory
 */
function cleanVideoFiles() {
  console.log('Cleaning up video files...');
  
  const uploadsDir = path.join(process.cwd(), 'uploads', 'videos');
  
  if (!fs.existsSync(uploadsDir)) {
    console.log('Uploads directory does not exist, skipping file cleanup.');
    return;
  }
  
  try {
    const files = fs.readdirSync(uploadsDir);
    
    for (const file of files) {
      if (file !== '.gitkeep') {
        fs.unlinkSync(path.join(uploadsDir, file));
        console.log(`Deleted file: ${file}`);
      }
    }
    
    console.log(`Deleted ${files.length} video files.`);
  } catch (error) {
    console.error('Error cleaning up video files:', error);
  }
}

// Run the cleanup
cleanDatabase().catch(error => {
  console.error('Error during database cleanup:', error);
});