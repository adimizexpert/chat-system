#!/bin/bash

echo "🚀 Starting deployment process..."

# Check if required tools are installed
if ! command -v railway &> /dev/null; then
    echo "❌ Railway CLI not found. Installing..."
    npm install -g @railway/cli
fi

if ! command -v vercel &> /dev/null; then
    echo "❌ Vercel CLI not found. Installing..."
    npm install -g vercel
fi

echo "✅ All tools are ready!"

# Build the client
echo "📦 Building client..."
cd client
npm run build
cd ..

# Deploy backend to Railway
echo "🚂 Deploying backend to Railway..."
cd server
railway login
railway init
railway up
cd ..

# Deploy frontend to Vercel
echo "🌐 Deploying frontend to Vercel..."
cd client
vercel --prod
cd ..

echo "✅ Deployment complete!"
echo "📋 Next steps:"
echo "1. Set up environment variables in Railway dashboard"
echo "2. Set up environment variables in Vercel dashboard"
echo "3. Update client .env with your Railway backend URL" 