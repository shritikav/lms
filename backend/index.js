import "dotenv/config"
import express from "express"
import connectDb from "./configs/db.js"
import authRouter from "./routes/authRoute.js"
import cookieParser from "cookie-parser"
import cors from "cors"
import userRouter from "./routes/userRoute.js"
import courseRouter from "./routes/courseRoute.js"
import reviewRouter from "./routes/reviewRoute.js"
import paymentRouter from "./routes/paymentRoute.js"
import { handleStripeWebhook } from "./controllers/paymentController.js"
import helmet from "helmet"
import rateLimit from "express-rate-limit"
import enrollRouter from "./routes/enrollRoute.js"
import quizRouter from "./routes/quizRoute.js"
import progressRouter from "./routes/progressRoute.js"
import { downloadCertificate } from "./controllers/certificateController.js"
import isAuth from "./middlewares/isAuth.js"
import authorize from "./middlewares/authorize.js"


const port = process.env.PORT || 8000


const requiredEnv = ['EMAIL', 'EMAIL_PASS', 'STRIPE_SECRET_KEY', 'STRIPE_WEBHOOK_SECRET'];
const missingEnv = requiredEnv.filter(key => !process.env[key]);
if (missingEnv.length > 0) {
    console.warn(`[WARNING] Missing environment variables: ${missingEnv.join(', ')}`);
    console.warn(`[WARNING] Some features (Email, Payment Verification) may not work correctly.`);
}
const app = express()


if (process.env.NODE_ENV === 'production') {
    app.set('trust proxy', 1)
}


app.use(
    helmet({
        crossOriginResourcePolicy: { policy: "cross-origin" },  // ALLOW external domains to load resources like videos
        crossOriginOpenerPolicy: { policy: "same-origin-allow-popups" },
    })
);

const allowedOrigins = (process.env.CLIENT_URL || "")
    .split(",")
    .map(origin => origin.trim().replace(/\/$/, ""))
    .filter(Boolean)
allowedOrigins.push("http://localhost:5173")

app.use(cors({
    origin: (origin, callback) => {
        // Allow requests without an Origin header (such as health checks), local dev,
        // and the deployed frontend URL(s) configured in CLIENT_URL.
        if (!origin || allowedOrigins.includes(origin.replace(/\/$/, ""))) {
            return callback(null, true)
        }
        return callback(new Error("Origin not allowed by CORS"))
    },
    credentials: true,
}))

// Rate limiter: basic protection against brute-force & DOS-ish requests
const limiter = rateLimit({
    windowMs: 15 * 60 * 1000, // 15 minutes
    max: 100, // limit each IP to 100 requests per windowMs
    standardHeaders: true,
    legacyHeaders: false,
})
app.use(limiter)

app.post("/api/webhook", express.raw({ type: 'application/json' }), handleStripeWebhook);
app.use(express.json())
app.use(cookieParser())
app.use("/public", express.static("public"))

app.use("/api/auth", authRouter)
app.use("/api/user", userRouter)
app.use("/api/course", courseRouter)
app.use("/api/review", reviewRouter)
app.use("/api/payment", paymentRouter)
app.use("/api/enroll", enrollRouter)
app.use("/api/quiz", quizRouter)
app.use("/api/progress", progressRouter)
app.get("/api/certificate/:courseId", isAuth, authorize("student"), downloadCertificate)

app.get("/", (req, res) => {
    res.send("Hello From Server")
})

app.listen(port, () => {
    console.log("Server Started on port", port)
    connectDb()
})
