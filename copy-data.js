import fs from 'fs';
import path from 'path';

const sourceDir = path.join(process.cwd(), 'server', 'data');
const destDir = path.join(process.cwd(), 'dist', 'server', 'data');

try {
  // Create destination directory if it doesn't exist
  if (!fs.existsSync(destDir)) {
    fs.mkdirSync(destDir, { recursive: true });
  }
  
  // Copy all files from source to destination
  const files = fs.readdirSync(sourceDir);
  for (const file of files) {
    const sourceFile = path.join(sourceDir, file);
    const destFile = path.join(destDir, file);
    fs.copyFileSync(sourceFile, destFile);
    console.log(`Copied ${file} to dist/server/data/`);
  }
  
  console.log('Data files copied successfully');
} catch (error) {
  console.error('Error copying data files:', error.message);
  process.exit(1);
}
