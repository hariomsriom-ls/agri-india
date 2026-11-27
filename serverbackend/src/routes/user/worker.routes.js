import { Router } from "express";
import { verifyJwt } from "../../middlewares/auth.middleware.js";
import { loginWorker, refreshAccessToken, logoutWorker, changeCurrentPassword } from "../../controllers/user.controller/worker.controller.js";
import { getUserDetails } from "../../services/getUserDetails.js";
import { worker } from "../../models/users/workers.js";
import { getPaymentDetails } from "../../controllers/payment.controller.js";
import { deleteReview, getReviews, postReviews } from "../../controllers/reviews.controllers.js";
import { getComplaints, postComplaints } from "../../controllers/complaint.controllers.js";
import { getProjects } from "../../controllers/project.controllers.js";
import { startConversation, leaveGroup, blockConversation, getCommunications } from "../../controllers/conversation.controller.js";
import { getConversationMessages } from "../../controllers/message.controller.js";
import {uploaduserProfileImage} from "../../services/uploadProfileImage.js"
import { upload, profileImageUpload, uploadDocumentFile } from "../../middlewares/multer.middleware.js";
import { getWorkerDocuments, uploadDocument } from "../../controllers/documents.controller.js";

const router = Router()


router.route("/login-worker").post(loginWorker)
router.route("/logout-worker").post(logoutWorker)
router.route("/change-password").post(changeCurrentPassword)
router.route("/get-user-details").get(verifyJwt(worker), getUserDetails)
router.route("/get-documents").get(verifyJwt(worker), getWorkerDocuments)
router.route("/upload-document").post(verifyJwt(worker), uploadDocumentFile, uploadDocument)
router.route("/get-payment-details").get( verifyJwt(worker), getPaymentDetails)
router.route("/get-review-details").get( verifyJwt(worker), getReviews)
router.route("/post-reviews").post( verifyJwt(worker), postReviews)
router.route("/delete-review/:reviewId").delete(verifyJwt(worker), deleteReview)
router.route("/get-complaints").get( verifyJwt(worker), getComplaints)
router.route("/get-projects").get(verifyJwt(worker), getProjects("worker"))
router.route("/post-complaints").get(verifyJwt(worker), postComplaints)
router.route("/profile-image").patch(verifyJwt(worker),profileImageUpload.single("image"),uploaduserProfileImage);


router.route("/get-communications/:conversationId/messages").get(verifyJwt(worker), getConversationMessages)
router.route("/get-communications").get(verifyJwt(worker), getCommunications)
router.route("/start-conversation").post(verifyJwt(worker), startConversation)
router.route("/leave-group").post(verifyJwt(worker), leaveGroup)
router.route("/block-conversation").post(verifyJwt(worker), blockConversation)

export default router
