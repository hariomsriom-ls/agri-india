import { Router } from "express";
import {googleLogin} from "./../services/googleauth.js"

const router = Router()

router.route("/google/login").post(googleLogin)

export default router