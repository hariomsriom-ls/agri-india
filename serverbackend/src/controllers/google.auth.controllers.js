import { ApiResponse, ApiError } from "../utils/ApiResponse.js";
import { asyncHandler } from "../utils/asynchandler.js";
import { OAuth2Client } from "google-auth-library";
import { GOOGLE_CLIENT_ID } from "../utils/googleConfig.js";
import { user as User } from "../models/users/user.js";
import { generateAccessAndRefreshToken } from "../services/token.service.js";
import { landowner } from "../models/users/landowner.js";
import { worker } from "../models/users/workers.js";
import { authority } from "../models/users/authority.js";


const tokenCookieOptions = () => ({
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: process.env.NODE_ENV === "production" ? "none" : "lax",
});

const client = new OAuth2Client(GOOGLE_CLIENT_ID)
const profileModels = { landowner, worker, authority };

export const googleLogin = asyncHandler(async (req, res) => {
    const { googleidToken } = req.body;
    if (!googleToken) throw new ApiError(400, "Google token is required");

    let ticket;
    try {
        ticket = await client.verifyIdToken({
            idToken: googleidToken,
            audience: GOOGLE_CLIENT_ID,
        });
    } catch {
        throw new ApiError(401, "Google authentication failed");
    }

    const payload = ticket.getPayload();
    if (!payload?.sub) throw new ApiError(401, "Google authentication failed");

    const user = await User.findOne({ googleId: payload.sub }).populate("profileId");
    if (!user) throw new ApiError(404, "Please register first");
    if (!user.profileId) throw new ApiError(404, "User profile not found");

  const ProfileModel = profileModels[user.role];
    if (!ProfileModel) throw new ApiError(400, "Invalid user role");

    const { accessToken, refreshToken } = await generateAccessAndRefreshToken(user.profileId);
    const loggedInUser = await ProfileModel.findById(user.profileId._id)
        .select("-password -refreshToken");
    if (!loggedInUser) throw new ApiError(404, "User profile not found");

    const options = tokenCookieOptions();

   return res.status(200)
        .cookie("accessToken", accessToken, options)
        .cookie("refreshToken", refreshToken, options)
        .json(new ApiResponse(200, { [user.role]: loggedInUser }, "Google login successful"))
});
