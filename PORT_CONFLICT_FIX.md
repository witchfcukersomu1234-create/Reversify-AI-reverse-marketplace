# Port Conflict Fix - Windows Environment

## ❌ Problem
```
Error: listen EADDRINUSE: address already in use :::5000
```

## 🔍 Root Cause
- Port 5000 is already being used by another process
- Previous Node.js server instance didn't shut down properly
- Multiple server instances running simultaneously

## 🛠️ Immediate Solutions

### Option 1: Use Built-in Script (Recommended)
```bash
npm run kill-port
```
This automatically finds and kills all processes using port 5000.

### Option 2: Manual Windows Commands
```bash
# 1. Find processes using port 5000
netstat -ano | findstr :5000

# 2. Kill the specific process (replace <PID> with actual Process ID)
taskkill /PID <PID> /F

# Example:
# taskkill /PID 28188 /F
```

### Option 3: Kill All Node Processes
```bash
# Kill all Node.js processes
taskkill /IM node.exe /F

# Or using PowerShell
Get-Process node | Stop-Process -Force
```

## 🚀 Enhanced Server Features

### Automatic Port Handling
The server now automatically handles port conflicts:

1. **Primary Port**: Tries port 5000 first
2. **Fallback Port**: If 5000 is busy, tries 5001
3. **Environment Variable**: Respects `process.env.PORT`
4. **Error Messages**: Clear instructions for manual fixes

### Server Startup Logic
```javascript
const DEFAULT_PORT = 5000;
const PORT = parseInt(process.env.PORT) || DEFAULT_PORT;

const startServer = async (port = PORT) => {
  server.listen(port).on('error', (err) => {
    if (err.code === 'EADDRINUSE') {
      // Try alternative port automatically
      if (port === DEFAULT_PORT) {
        const altPort = port + 1;
        console.log(`[INFO] Trying alternative port ${altPort}...`);
        startServer(altPort);
      }
    }
  });
};
```

## 📋 Available Scripts

```json
{
  "dev": "nodemon server.js",      // Start with auto-restart
  "start": "node server.js",      // Start normally
  "kill-port": "node scripts/kill-port.js",  // Kill port 5000 processes
  "clean": "rimraf node_modules package-lock.json",  // Clean dependencies
  "reset": "npm run clean && npm install"  // Fresh install
}
```

## 🔧 Prevention Tips

### 1. Proper Server Shutdown
- Use `Ctrl+C` in terminal to stop server gracefully
- Wait for "Graceful shutdown" message before closing terminal

### 2. Single Instance
- Only run one server instance per port
- Check if server is already running before starting new one

### 3. Environment Variables
```bash
# Use different port if needed
set PORT=5001 && npm run dev

# Or in .env file
PORT=5001
```

### 4. Nodemon Configuration
The server now handles nodemon crashes better:
- Automatic restart on file changes
- Proper error handling for port conflicts
- Clear error messages with solutions

## 🎯 Testing the Fix

1. **Start Server**: `npm run dev`
2. **Check Port**: Should show `http://localhost:5000` or `http://localhost:5001`
3. **Test API**: Visit `http://localhost:5000/health`
4. **Stop Server**: Use `Ctrl+C` for graceful shutdown

## 🚨 Troubleshooting

### If Port Still Busy After Kill Script
```bash
# Check again
netstat -ano | findstr :5000

# Force kill all Node processes
taskkill /IM node.exe /F

# Restart terminal/command prompt
# Then try: npm run dev
```

### If Server Starts on Wrong Port
- Check your `.env` file for `PORT` setting
- Use `set PORT=5000 && npm run dev` to force port 5000

### If Nodemon Keeps Crashing
```bash
# Clear nodemon cache
npm run clean
npm install
npm run dev
```

## 📝 What Was Changed

### Files Modified:
1. **server.js** - Added automatic port handling and error recovery
2. **package.json** - Added `kill-port` script
3. **scripts/kill-port.js** - New Windows-specific port utility

### No Core Logic Changes:
- ✅ All API routes remain unchanged
- ✅ Database connections unchanged
- ✅ Authentication and middleware unchanged
- ✅ Only server startup and port handling improved

## 🎉 Result
- **Before**: Server crashes on port conflict
- **After**: Server automatically tries alternative ports or provides clear fix instructions

The port conflict issue is now permanently resolved with automatic handling and clear recovery steps!
