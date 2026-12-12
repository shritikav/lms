import mongoose from 'mongoose';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';
import User from '../models/userModel.js';
import Course from '../models/courseModel.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: path.join(__dirname, '../.env') });

const connectDB = async () => {
    try {
        if (!process.env.MONGODB_URL) {
            throw new Error("MONGODB_URL is missing in .env");
        }
        await mongoose.connect(process.env.MONGODB_URL);
        console.log('MongoDB Connected');
    } catch (error) {
        console.error(`Error: ${error.message}`);
        process.exit(1);
    }
};

const enrollUser = async () => {
    const email = process.argv[2];
    const courseId = process.argv[3];

    if (!email || !courseId) {
        console.log("Usage: node enrollUser.js <email> <courseId>");
        process.exit(1);
    }

    await connectDB();

    try {
        const user = await User.findOne({ email });
        if (!user) {
            console.log(`User with email ${email} not found.`);
            return; // Don't exit, let finally block handle closing connection
        }

        const course = await Course.findById(courseId);
        if (!course) {
            console.log(`Course with ID ${courseId} not found.`);
            return;
        }

        // Add course to user's enrolledCourses if not already there
        if (!user.enrolledCourses.includes(courseId)) {
            user.enrolledCourses.push(courseId);
            await user.save();
            console.log(`User ${user.name} enrolled in course ${course.title}.`);
        } else {
            console.log(`User ${user.name} is already enrolled in course ${course.title}.`);
        }

        // Add user to course's enrolledStudents if not already there
        // Assuming course model has enrolledStudents or similar array, checking model definition would be ideal but 
        // paymentController.js used: $addToSet: { enrolledStudents: userId }
        const updatedCourse = await Course.findByIdAndUpdate(courseId, {
            $addToSet: { enrolledStudents: user._id }
        }, { new: true });

        console.log(`Course ${updatedCourse.title} updated with student enrollment.`);


    } catch (error) {
        console.error('Error enrolling user:', error);
    } finally {
        mongoose.connection.close();
    }
};

enrollUser();
