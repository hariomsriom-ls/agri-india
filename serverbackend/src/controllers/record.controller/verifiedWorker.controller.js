import { ApiError, ApiResponse } from "../../utils/ApiResponse.js";
import { asyncHandler } from "../../utils/asynchandler.js";
import { Address } from "../../models/address/address.js";
import { authority } from "../../models/users/authority.js";
import { worker } from "../../models/users/workers.js";

export const getverifiedWorkers = asyncHandler(async(req,res)=>{
      const userId = req.user?._id;
      const userRole = req.user?.role;
  if (!userId ||userRole !== "authority") throw new ApiError(401, "Unauthorized request");


    const currentAuthority = await authority.findById(userId).select("workingZone").lean();
    if (!currentAuthority) throw new ApiError(404, "Authority not found");

    const workingZone = await Address.findById(currentAuthority.workingZone)
      .select("city state country")
      .lean();
    if (!workingZone) throw new ApiError(404, "Authority working zone not found");

    const verifiedWorkers = await worker.aggregate([
      {
        $lookup: {
          from: "addresses",
          localField: "address",
          foreignField: "_id",
          as: "address",
        },
      },
      { $unwind: "$address" },
      {
        $match: {
          "address.state": workingZone.state,
          "address.country": workingZone.country,
          $expr: {
            $eq: [
              { $toLower: "$address.city" },
              workingZone.city.trim().toLowerCase(),
            ],
          },
        },
      },
      {
        $project: {
          _id: 1,
          fullName: 1,
          email: 1,
          mobileNumber: 1,
          image: 1,
          governmentid: 1,
          DOB: 1,
          workingZone: 1,
          workerSalary: 1,
          workingTime: 1,
          bonus: 1,
          "address.city": 1,
          "address.state": 1,
          "address.country": 1,
          "address.pincode": 1,
          "address.district":1,
        },
      },
    ]);
  
    return res.status(200).json(new ApiResponse(200, verifiedWorkers, "Workers fetched successfully"));
});
