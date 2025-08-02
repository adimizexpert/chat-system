#!/bin/bash

echo "🚀 Starting simple deployment process..."

# Check if we're in the right directory
if [ ! -f "package.json" ]; then
    echo "❌ Error: Not in the project root directory"
    exit 1
fi

echo "✅ Project structure verified"

# Install dependencies
echo "📦 Installing dependencies..."
npm run install-all

# Create environment files if they don't exist
if [ ! -f "server/.env" ]; then
    echo "📝 Creating server environment file..."
    cp server/env.example server/.env
    echo "⚠️  Please edit server/.env with your credentials"
fi

if [ ! -f "client/.env" ]; then
    echo "📝 Creating client environment file..."
    echo "REACT_APP_SERVER_URL=http://localhost:5000" > client/.env
fi

echo ""
echo "🎯 Next Steps:"
echo "1. Create a GitHub repository"
echo "2. Push your code: git remote add origin YOUR_REPO_URL && git push -u origin master"
echo "3. Go to https://render.com and deploy your app"
echo "4. Set up MongoDB Atlas and Cloudinary"
echo "5. Update environment variables in Render dashboard"
echo ""
echo "📖 See HOSTING_GUIDE.md for detailed instructions"
echo ""
echo "🌐 Your app will be live at: https://your-app-name.onrender.com" 