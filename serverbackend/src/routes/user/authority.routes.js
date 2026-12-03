import { Router } from "express";
import multer from "multer";
import { ApiError } from "../../utils/ApiResponse.js";
import { verifyJwt } from "../../middlewares/auth.middleware.js";
import { refreshAccessToken } from "../../controllers/user.controller/authority.controller.js";
import { acceptWorker, loginorganizationAuthority, logoutorganizationAuthority, registerAuthority, rejectWorker, showPendingWorkerList } from "../../controllers/user.controller/authority.controller.js";
import { getUserDetails } from "../../services/getUserDetails.js";
import{ authority } from "../../models/users/authority.js";
import { getPaymentDetails } from "../../controllers/payment.controller.js";
import { getReviews, postReviews, deleteReview } from "../../controllers/reviews.controllers.js";
import { getNotifications } from "../../controllers/notifiications.controller.js";
import { getComplaints } from "../../controllers/complaint.controllers.js";
import { getProjects } from "../../controllers/project.controllers.js";
import { startConversation, leaveGroup, blockConversation, getCommunications } from "../../controllers/conversation.controller.js";
import { getConversationMessages } from "../../controllers/message.controller.js";
import {uploaduserProfileImage} from "../../services/uploadProfileImage.js"
import { upload, profileImageUpload } from "../../middlewares/multer.middleware.js";
import { getLandRecords, verifyLand} from "../../controllers/record.controller/landRecord.controller.js";
import {profileUpdateUser} from "../../services/updateProfile.js";
import {getLandowners} from "../../controllers/record.controller/verifiedLandowner.controller.js";
import {getverifiedWorkers} from "../../controllers/record.controller/verifiedWorker.controller.js";
import { getAuthorityDocuments } from "../../controllers/documents.controller.js";
const router = Router()

router.route("/register-authority").post(registerAuthority)
router.route("/login-authority").post(loginorganizationAuthority)
router.route("/logout").post(logoutorganizationAuthority)
router.route("/accept-register-worker").post(acceptWorker)
router.route("/reject-worker").post(rejectWorker)
router.route("/worker-approvallist").post(showPendingWorkerList)
router.route("/refresh-access-token").post(refreshAccessToken)

router.route("/get-user-details").get(verifyJwt(authority), getUserDetails)
router.route("/get-payment-details").get(verifyJwt(authority), getPaymentDetails)
router.route("/get-Review-details").get(verifyJwt(authority), getReviews)
router.route("/get-notifications").get(verifyJwt(authority), getNotifications)
router.route("/get-complaints").get(verifyJwt(authority), getComplaints)
router.route("/get-projects").get(verifyJwt(authority), getProjects("authority"))

router.route("/post-Review").post(verifyJwt(authority), postReviews)
router.route("/post-reviews").post(verifyJwt(authority), postReviews)
router.route("/delete-Review/:reviewId").delete(verifyJwt(authority), deleteReview)
router.route("/profile-image").patch(verifyJwt(authority), (req, res, next) => {
    profileImageUpload.single("image")(req, res, (error) => {
        if (error instanceof multer.MulterError) {
            return next(new ApiError(error.code === "LIMIT_FILE_SIZE" ? 413 : 400,
                error.code === "LIMIT_FILE_SIZE" ? "Image must be 5 MB or smaller" : error.message));
        }
        next(error);
    });
}, uploaduserProfileImage);
router.route("/update-user-details").patch( verifyJwt(authority), profileUpdateUser)
router.route("/get-land-records").get(verifyJwt(authority), getLandRecords)
router.route("/verify-land-records/:landrecordId").patch(verifyJwt(authority), verifyLand)
router.route("/get-documents").get(verifyJwt(authority), getAuthorityDocuments)


router.route("/get-communications/:conversationId/messages").get(verifyJwt(authority), getConversationMessages)
router.route("/get-communications").get(verifyJwt(authority), getCommunications)
router.route("/start-conversation").post(verifyJwt(authority), startConversation)
router.route("/leave-group").post(verifyJwt(authority), leaveGroup)
router.route("/block-conversation").post(verifyJwt(authority), blockConversation)

router.route("/get-verified-Workers").get(verifyJwt(authority), getverifiedWorkers)
router.route("/get-verified-landowners").get(verifyJwt(authority), getLandowners)

export default router
