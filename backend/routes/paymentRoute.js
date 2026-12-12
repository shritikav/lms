import express from "express";
import isAuth from "../middlewares/isAuth.js";
import Stripe from "stripe";
import dotenv from "dotenv";
import User from "../models/userModel.js"
import Course from "../models/courseModel.js"

dotenv.config();

const router = express.Router();

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY);

router.post("/create-checkout-session", isAuth, async (req, res) => {
    try {
        const { courseId } = req.body;
        const course = await Course.findById(courseId);
        if (!course) {
            return res.status(404).json({ message: "Course not found" });
        }

        if (course.creator.toString() === req.userId.toString()) {
            return res.status(400).json({ message: "You cannot purchase your own course" });
        }

        if (course.enrolledStudents.includes(req.userId)) {
            return res.status(400).json({ message: "User is already enrolled in this course" });
        }

        const session = await stripe.checkout.sessions.create({
            payment_method_types: ["card"],
            mode: "payment",
            metadata: {
                courseId: courseId,
                userId: req.userId,
            },
            line_items: [
                {
                    price_data: {
                        currency: "inr",
                        product_data: {
                            name: course.title,
                        },
                        unit_amount: Math.round(course.price * 100), // Rs. to paise
                    },
                    quantity: 1,
                },
            ],
            success_url: `${process.env.CLIENT_URL || 'http://localhost:5173'}/payment-success/${courseId}?session_id={CHECKOUT_SESSION_ID}`,


            cancel_url: `${process.env.CLIENT_URL || 'http://localhost:5173'}/`,
        });

        res.json({ url: session.url });
    } catch (err) {
        console.log(err)
        res.status(500).json({ error: err.message });
    }
});

router.post("/verify-payment", isAuth, async (req, res) => {
    try {
        const { sessionId, courseId } = req.body;
        const session = await stripe.checkout.sessions.retrieve(sessionId);

        if (session.payment_status === "paid") {
            const courseIdFromMeta = session.metadata.courseId;
            const userIdFromMeta = session.metadata.userId;

            if (courseIdFromMeta !== courseId.toString() || userIdFromMeta !== req.userId.toString()) {
                return res.status(400).json({ message: "Invalid session metadata" });
            }

            await Course.findByIdAndUpdate(courseId, {
                $addToSet: { enrolledStudents: req.userId },
            });

            await User.findByIdAndUpdate(req.userId, {
                $addToSet: { enrolledCourses: courseId },
            });

            res.status(200).json({ message: "Payment verified and user enrolled" });
        } else {
            res.status(400).json({ message: "Payment not successful" });
        }
    } catch (err) {
        console.log(err);
        res.status(500).json({ error: err.message });
    }
});

export default router;
