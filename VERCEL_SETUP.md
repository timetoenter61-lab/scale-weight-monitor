# Vercel Environment Variables Setup Guide

## Overview
The Scale Weight Monitor API requires Upstash Redis credentials to store and retrieve weight data. These credentials must be added to your Vercel project as environment variables.

## Required Environment Variables

| Variable Name | Description | Example |
|---|---|---|
| `UPSTASH_REDIS_REST_URL` | Your Upstash Redis REST endpoint | `https://your-db.upstash.io` |
| `UPSTASH_REDIS_REST_TOKEN` | Your authentication token | `sk_live_a12...` |

## Step-by-Step Setup

### 1. Access Your Vercel Project Settings
- Go to [vercel.com](https://vercel.com)
- Navigate to your **scale-weight-monitor** project
- Click on **Settings** in the top navigation bar

### 2. Navigate to Environment Variables
- In the left sidebar, click **Environment Variables**
- You should see an empty list or existing variables

### 3. Add UPSTASH_REDIS_REST_URL
- Click **Add New** button
- **Name**: `UPSTASH_REDIS_REST_URL`
- **Value**: Paste your complete REST endpoint URL (e.g., `https://your-db.upstash.io`)
- **Environment**: Select all (Production, Preview, Development)
- Click **Save**

### 4. Add UPSTASH_REDIS_REST_TOKEN
- Click **Add New** button again
- **Name**: `UPSTASH_REDIS_REST_TOKEN`
- **Value**: Paste your token (e.g., `sk_live_a12...`)
- **Environment**: Select all (Production, Preview, Development)
- Click **Save**

### 5. Redeploy Your Project
After adding the environment variables, Vercel will automatically redeploy your project. You can:
- Wait for automatic redeploy (may take 1-2 minutes)
- Or manually trigger a redeploy:
  - Go to **Deployments** tab
  - Find your latest deployment
  - Click the three dots (⋮)
  - Select **Redeploy**

## Verification

Once deployed, test the API:

```bash
# Test homepage (should return 200)
curl https://www.kineticmeasure.net/

# Test API endpoints
curl https://www.kineticmeasure.net/api/latest
curl https://www.kineticmeasure.net/api/data?net=75.5&unit=kg
curl https://www.kineticmeasure.net/api/history
```

## Troubleshooting

### Still getting 500 errors?
1. **Double-check the values** - Make sure no extra spaces or typos in credentials
2. **Wait for redeploy** - After adding env vars, wait 2-3 minutes for Vercel to redeploy
3. **Check Vercel logs** - In Deployments tab, click on your latest deployment to see logs
4. **Verify Upstash credentials** - Log into your Upstash dashboard and confirm the URL and token are correct

### How to find your credentials in Upstash
1. Go to [console.upstash.io](https://console.upstash.io)
2. Select your Redis database
3. Click **REST API** tab
4. Copy:
   - **Endpoint** → Use for `UPSTASH_REDIS_REST_URL`
   - **Token** → Use for `UPSTASH_REDIS_REST_TOKEN`

## Security Notes
- ✅ These credentials are stored securely in Vercel
- ✅ They are only accessible to your deployments
- ✅ They are NOT stored in your git repository
- ✅ Never commit credentials to version control

## What These Variables Do
- **UPSTASH_REDIS_REST_URL**: Tells the API where your Redis database is located
- **UPSTASH_REDIS_REST_TOKEN**: Authenticates your API requests to Upstash

The API uses these to:
1. Store the latest weight reading (`/api/data`)
2. Retrieve current readings (`/api/latest`)
3. Maintain reading history (`/api/history`)
