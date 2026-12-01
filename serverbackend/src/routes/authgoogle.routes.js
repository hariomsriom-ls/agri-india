import { Router } from "express";
import {googleLogin} from "../controllers/google.auth.controllers.js"

const router = Router()
router.route("/google/login").post(googleLogin)

export default router