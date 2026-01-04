const express = require("express")
const axios = require("axios")
const cors = require("cors")
const Redis = require('redis')

const redisClient = Redis.createClient()

const DEFAULT_EXPIRATION = 3600 // 1 hour

redisClient.connect()
  .then(() => console.log("✅ Redis connected"))
  .catch(err => console.error("❌ Redis error", err))

const app = express()
app.use(express.urlencoded({ extended: true}))
app.use(cors())

app.get("/photos", async (req, res) => {


    const albumId = req.query.albumId || "all" // if no albumId is provided, we will use "all" as the key. That means we are caching all photos
    const cacheKey = `photos:${albumId}`

    const cached = await redisClient.get(cacheKey)

    if(cached) {
        console.log("Cache Hit") 
        return res.json(JSON.parse(cached))
    }

    console.log("Cache Miss")

    let data

    // Fetch from API
    if(albumId === "all") {
        const response = await axios.get(
            "https://jsonplaceholder.typicode.com/photos"
        )
        data = response.data
    } else {
        const response = await axios.get(
            "https://jsonplaceholder.typicode.com/photos",
            { params: { albumId }}       
        )
        data = response.data
    }

    await redisClient.setEx(
        cacheKey,
        DEFAULT_EXPIRATION,
        JSON.stringify(data)
    )

    res.json(data)
})

app.get("/photos/:id", async (req, res) => {
    const { data } = await axios.get(
        `https://jsonplaceholder.typicode.com/photos/${req.params.id}`
    )

    res.json(data)
})

app.listen(3000, () => {
    console.log("🚀 Server running on http://localhost:3000")
})
