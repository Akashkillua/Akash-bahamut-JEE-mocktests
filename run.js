const { spawn } = require('child_process');
const path = require('path');

// Function to run a command in a specific directory
const runCommand = (command, args, cwd) => {
  return new Promise((resolve, reject) => {
    const process = spawn(command, args, {
      cwd,
      stdio: 'inherit',
      shell: true
    });

    process.on('close', code => {
      if (code !== 0) {
        reject(new Error(`Command failed with exit code ${code}`));
        return;
      }
      resolve();
    });
  });
};

// Main function to run the application
const runApp = async () => {
  try {
    console.log('Starting JEE Test Platform...');
    
    // Run the server and client concurrently
    await runCommand('npm', ['run', 'dev'], path.resolve(__dirname));
  } catch (error) {
    console.error('Error running application:', error.message);
    process.exit(1);
  }
};

// Run the application
runApp();