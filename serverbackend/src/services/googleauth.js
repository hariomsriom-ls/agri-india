import { ApiResponse, ApiError } from "../utils/ApiResponse.js";
import{OAuth2Client} from "google-auth-library";
import {GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET} from "../utils/googleConfig.js";
import mongoose from "mongoose";
import { worker } from "../models/users/workers.js";
import { landowner } from "../models/users/landowner.js";
import { organizationauthority } from "../models/users/authority.js";

const client = new OAuth2Client(GOOGLE_CLIENT_ID)
export const googleLogin = async(req, res) => {
    try{
        const {googleToken} = req.body;
        const ticket = await client.verifyIdToke({
            idToken:googleToken,
            audience:GOOGLE_CLIENT_ID
        });
        const payload = ticket.getPayload();
        const {sub,emai,name} = payload;
        let user = await User.findone({email});
        if(!user)
        return res.status(200).json(
            new ApiResponse(200, {}, "google token verified")
        )
    }catch(error){
        throw new ApiError(300, "google authentication failed");
    }
}