#!/usr/bin/env node
import fs from 'fs';
import path from 'path';

const sourceDir = path.join(process.cwd(), 'server', 'data');
const destDir = path.join(process.cwd(), 'dist', 'server', 'data');

try {
  // Create destination directory
  fs.mkdirSync(destDir, { recursive: true });
  
  // Copy CSV files
  const files = fs.readdirSync(sourceDir).filter(f => f.endsWith('.csv'));
  for (const file of files) {
    const src = path.join(sourceDir, file);
    const dest = path.join(destDir, file);
    fs.copyFileSync(src, dest);
    console.log(`✓ Copied ${file} to dist/server/data/`);
  }
  
  if (files.length === 0) {
    console.log('⚠ No CSV files found to copy');
  } else {
    console.log(`✓ Successfully copied ${files.length} CSV file(s) for production`);
  }
} catch (error) {
  console.error('✗ Error copying CSV files:', error.message);
  process.exit(1);
}
