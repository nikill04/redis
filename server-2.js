const express = require("express")
const axios = require("axios")
const cors = require("cors")
const Redis = require('redis')

const redisClient = Redis.createClient()

const DEFAULT_EXPIRATION = 3600 // seconds

redisClient.connect()
  .then(() => console.log("✅ Redis connected"))
  .catch(err => console.error("❌ Redis error", err))

const app = express()
app.use(express.urlencoded({ extended: true}))
app.use(cors())

app.get("/photos", async (req, res) => {
    
    const albumId = req.query.albumId
    const {data} = await axios.get(
        "https://jsonplaceholder.typicode.com/photos",
        {params: { albumId }}
    )
    redisClient.setEx('photos', DEFAULT_EXPIRATION, JSON.stringify(data)) // we are trying to store that data inside redis cache with an expiration time. Data here is array of values, but inside redis we can store only string values, so we are converting it to string using JSON.stringify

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
