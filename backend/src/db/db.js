const dns = require("dns");
dns.setServers(["8.8.8.8", "8.8.4.4"]);
const mongoose = require("mongoose");

const connectDB = async () => {
    const mongoUri = process.env.MONGO_URI;

    if (typeof mongoUri !== "string" || mongoUri.trim() === "") {
        throw new Error("MONGO_URI is required");
    }

    if (!/^mongodb(?:\+srv)?:\/\//i.test(mongoUri.trim())) {
        throw new Error("MONGO_URI must use mongodb:// or mongodb+srv://");
    }

    try {
        await mongoose.connect(mongoUri.trim(), {
            serverSelectionTimeoutMS: 10000
        });
        console.log("MongoDB connection established");
    } catch (error) {
        // Do not log the URI or the raw driver error; either could contain credentials.
        console.error(`MongoDB connection failed (${error.name || "connection error"})`);
        throw new Error("MongoDB connection failed");
    }
};

module.exports = connectDB;
