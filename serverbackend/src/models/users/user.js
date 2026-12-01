import mongoose, {Schema} from "mongoose"
import{landowner} from "./landowner.js"
import {worker} from "./workers.js"
import {authority} from "./authority.js"


const userSchema = new mongoose.Schema({
  name: {type: String,required: true},
  email: {type: String,required: true,unique: true,lowercase: true,trim: true},
  googleId: {type: String,unique: true,sparse: true},
  role: {type: String,enum: ["landowner", "worker", "authority"],required: true},
  profileId: {type: mongoose.Schema.Types.ObjectId,required: true,refPath: "role"}
});


 userSchema.methods.generateAccessToken=async function(){
return jwt.sign({
        _id: this._id,
        userName: this.name,
        email: this.email
    },
    process.env.ACCESS_TOKEN_SECRET,
        {
            expiresIn: process.env.ACCESS_TOKEN_EXPIRY
        }
       )}

userSchema.methods.generateRefreshToken = function(){
    return jwt.sign({
        _id: this._id,
    },
        process.env.REFRESH_TOKEN_SECRET,
        {
            expiresIn:process.env.REFRESH_TOKEN_EXPIRY
        }
    )
}

export const user = mongoose.model("user", userSchema)