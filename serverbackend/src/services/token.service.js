import jwt from "jsonwebtoken";
import { ApiError } from "../utils/ApiResponse.js";

export const generateAccessAndRefreshToken = async (profile) => {
    if (!profile?._id || typeof profile.save !== "function") {
        throw new ApiError(400, "A valid user profile is required to generate tokens");
    }

    try {
        const tokenPayload = {
            _id: profile._id,
            userName: profile.userName,
            fullName: profile.fullName,
        };

        const accessToken = jwt.sign(
            tokenPayload,
            process.env.ACCESS_TOKEN_SECRET,
            { expiresIn: process.env.ACCESS_TOKEN_EXPIRY }
        );
        const refreshToken = jwt.sign(
            { _id: profile._id },
            process.env.REFRESH_TOKEN_SECRET,
            { expiresIn: process.env.REFRESH_TOKEN_EXPIRY }
        );

        profile.refreshToken = refreshToken;
        await profile.save({ validateBeforeSave: false });

        return { accessToken, refreshToken };
    } catch (error) {
        throw new ApiError(500, "Something went wrong while generating access and refresh tokens");
    }
};
