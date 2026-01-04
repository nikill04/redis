const express = require("express")
const axios = require("axios")
const cors = require("cors")
const redis = require("redis")

const app = express()
app.use(cors())

// 1️⃣ Create Redis client
const redisClient = redis.createClient()

// 2️⃣ Connect to Redis
redisClient.connect()
  .then(() => console.log("✅ Redis connected"))
  .catch(err => console.error("❌ Redis error", err))

const DEFAULT_EXPIRATION = 3600 // 1 hour

// =====================
// GET /photos
// =====================
app.get("/photos", async (req, res) => {

    const albumId = req.query.albumId || "all"
    const cacheKey = `photos:${albumId}`

    const photos = await getOrSetCache(cacheKey, async () => {

        if (albumId === "all") {
            const response = await axios.get(
                "https://jsonplaceholder.typicode.com/photos"
            )
            return response.data
        } else {
            const response = await axios.get(
                "https://jsonplaceholder.typicode.com/photos",
                { params: { albumId } }
            )
            return response.data
        }

    })

    res.json(photos)
})

// =====================
// GET /photos/:id
// =====================
app.get("/photos/:id", async (req, res) => {

    const cacheKey = `photo:${req.params.id}`

    const photo = await getOrSetCache(cacheKey, async () => {
        const response = await axios.get(
            `https://jsonplaceholder.typicode.com/photos/${req.params.id}`
        )
        return response.data
    })

    res.json(photo)
})

// =====================
// Cache helper function
// =====================
async function getOrSetCache(key, fetchFunction) {

    // 1️⃣ Try Redis first
    const cachedData = await redisClient.get(key)

    if (cachedData) {
        console.log("⚡ Cache Hit:", key)
        return JSON.parse(cachedData)
    }

    console.log("❌ Cache Miss:", key)

    // 2️⃣ If not in Redis, fetch fresh data
    const freshData = await fetchFunction()

    // 3️⃣ Save to Redis
    await redisClient.setEx(
        key,
        DEFAULT_EXPIRATION,
        JSON.stringify(freshData)
    )

    return freshData
}

// =====================
app.listen(3000, () => {
    console.log("🚀 Server running on http://localhost:3000")
})
