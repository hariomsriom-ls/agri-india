import { Router } from "express";
import {googleLogin} from "./../services/googleauth.js"

const router = Router()


router.route("/authorization").get(getState)
router.route("/google").post(googleLogin)

export default router