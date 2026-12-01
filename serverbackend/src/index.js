//import dotenv from "dotenv";
import "dotenv/config";
import connectDB from "./db/index.js";

//dotenv.config();

import { app } from "./app.js";



connectDB()

.then(()=>{
    app.on("error", (error)=>{
        console.log("error",error);
        throw error
    })
    const PORT = process.env.PORT || 8000;
    app.listen(PORT, "0.0.0.0", () =>{
        console.log(`Server is running at port: ${PORT}`)
    })
})
.catch((err) =>{
    console.log("MONGODB CONNECTION FAILED", err)
})



