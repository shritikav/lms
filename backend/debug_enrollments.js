import mongoose from 'mongoose';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';
import User from './models/userModel.js';
import Course from './models/courseModel.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: path.join(__dirname, '.env') });

console.log('Current directory:', process.cwd());
// console.log('Loading .env from:', path.join(__dirname, '.env'));
console.log('MONGODB_URL exists:', !!process.env.MONGODB_URL);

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

const debugEnrollments = async () => {
    await connectDB();

    try {
        const users = await User.find({}).populate('enrolledCourses');
        console.log(`Found ${users.length} users.`);

        for (const user of users) {
            console.log(`User: ${user.name} (${user.email})`);
            console.log(`  Enrolled Courses Count: ${user.enrolledCourses.length}`);
            if (user.enrolledCourses.length > 0) {
                user.enrolledCourses.forEach(course => {
                    if (course) {
                        console.log(`    - ${course.title} (${course._id})`);
                    } else {
                        console.log(`    - [Null/Missing Course]`);
                    }
                });
            } else {
                const rawUser = await User.findById(user._id);
                console.log(`  Raw Enrolled IDs: ${JSON.stringify(rawUser.enrolledCourses)}`);
            }
            console.log('---');
        }

        console.log('\n--- Available Courses ---');
        const courses = await Course.find({});
        courses.forEach(c => {
            console.log(`- ${c.title} (ID: ${c._id})`);
        });

    } catch (error) {
        console.error('Error:', error);
    } finally {
        mongoose.connection.close();
    }
};

debugEnrollments();
