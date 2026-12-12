
import Stripe from "stripe"
import Course from "../models/courseModel.js"
import Order from "../models/orderModel.js"
import User from "../models/userModel.js"







const stripe = new Stripe(process.env.STRIPE_SECRET_KEY);

export const handleStripeWebhook = async (req, res) => {
  const sig = req.headers["stripe-signature"];
  let event;

  try {
    if (!process.env.STRIPE_WEBHOOK_SECRET) {
      console.error("Missing STRIPE_WEBHOOK_SECRET in .env");
      return res.status(500).send("Server configuration error: Missing Stripe Webhook Secret");
    }

    event = stripe.webhooks.constructEvent(
      req.body,
      sig,
      process.env.STRIPE_WEBHOOK_SECRET
    );
    console.log("Stripe Webhook Verified. Event Type:", event.type);
  } catch (err) {
    console.error("Webhook signature verification failed.", err.message);
    return res.status(400).send(`Webhook Error: ${err.message}`);
  }

  // Handle the event
  if (event.type === "checkout.session.completed") {
    const session = event.data.object;
    const { courseId, userId } = session.metadata;

    if (courseId && userId) {
      try {
        await Course.findByIdAndUpdate(courseId, {
          $addToSet: { enrolledStudents: userId },
        });
        await User.findByIdAndUpdate(userId, {
          $addToSet: { enrolledCourses: courseId },
        });
        console.log(`User ${userId} enrolled in course ${courseId}`);
      } catch (error) {
        console.error("Error enrolling user:", error);
      }
    }
  }

  res.status(200).send();
};
