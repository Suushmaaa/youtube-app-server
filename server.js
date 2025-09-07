const express = require('express');
const { MongoClient } = require('mongodb');
const axios = require('axios');
const cors = require('cors');

const app = express();
const PORT = 3000;

// Middleware
app.use(cors());
app.use(express.json());

// MongoDB connection string
const MONGODB_URI = "mongodb+srv://sushmarachakonda98_db_user:tX1UYg8IzKH4EuBm@youtube-app.icuph5x.mongodb.net/?retryWrites=true&w=majority&appName=youtube-app";

// YouTube API key
const YOUTUBE_API_KEY = "AIzaSyAXNsQi3nFSS_HZ9ExJfW1UEC-WaE1fSOI";

// MongoDB client
let db;

// Connect to MongoDB
MongoClient.connect(MONGODB_URI)
  .then(client => {
    console.log('Connected to MongoDB');
    db = client.db('youtube_app');
  })
  .catch(error => console.error('MongoDB connection error:', error));

// Helper function to fetch YouTube video details
async function fetchYouTubeVideoDetails(videoIds) {
  try {
    const videoIdsString = videoIds.join(',');
    const url = `https://www.googleapis.com/youtube/v3/videos`;
    
    const response = await axios.get(url, {
      params: {
        part: 'snippet,contentDetails,statistics',
        id: videoIdsString,
        key: YOUTUBE_API_KEY
      }
    });

    return response.data.items;
  } catch (error) {
    console.error('YouTube API error:', error);
    throw error;
  }
}

// API endpoint to get all videos
app.get('/api/videos', async (req, res) => {
  try {
    // Fetch video IDs from MongoDB
    const videos = await db.collection('videos').find({}).toArray();
    const videoIds = videos.map(video => video.videoId);

    console.log('Video IDs from MongoDB:', videoIds);

    // Fetch details from YouTube API
    const youtubeVideos = await fetchYouTubeVideoDetails(videoIds);

    // Combine the data
    const enrichedVideos = youtubeVideos.map(video => ({
      id: video.id,
      videoId: video.id,
      title: video.snippet.title,
      channelTitle: video.snippet.channelTitle,
      description: video.snippet.description,
      thumbnail: video.snippet.thumbnails.medium.url,
      duration: video.contentDetails.duration,
      viewCount: video.statistics.viewCount,
      publishedAt: video.snippet.publishedAt
    }));

    res.json({
      success: true,
      data: enrichedVideos
    });

  } catch (error) {
    console.error('Error fetching videos:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch videos'
    });
  }
});

// Test endpoint
app.get('/api/test', (req, res) => {
  res.json({ message: 'Server is working!' });
});

// Start server
app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
  console.log(`Test: http://localhost:${PORT}/api/test`);
  console.log(`Videos: http://localhost:${PORT}/api/videos`);
});