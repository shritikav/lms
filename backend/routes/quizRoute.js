import express from "express"
import isAuth from "../middlewares/isAuth.js"
import authorize from "../middlewares/authorize.js"
import { generateQuiz, getManageQuiz, getQuiz, saveQuiz, submitQuiz } from "../controllers/quizController.js"

const quizRouter = express.Router()

quizRouter.post("/:courseId/generate", isAuth, authorize("educator"), generateQuiz)
quizRouter.put("/:courseId", isAuth, authorize("educator"), saveQuiz)
quizRouter.get("/:courseId/manage", isAuth, authorize("educator"), getManageQuiz)
quizRouter.get("/:courseId", isAuth, authorize("student"), getQuiz)
quizRouter.post("/:courseId/submit", isAuth, authorize("student"), submitQuiz)

export default quizRouter
