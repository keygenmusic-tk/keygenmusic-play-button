import fs from 'fs-extra';
import path from 'node:path';


const SRC_DIR = './src';
const DIST_DIR = './dist';

// The extension runs from source as-is (native ES modules), so the build is a clean copy.
await fs.emptyDir(DIST_DIR);
await fs.copy(SRC_DIR, DIST_DIR, {
    filter: src => !path.basename(src).startsWith('.'),
});
console.log(`Extension copied to ${DIST_DIR}`);
