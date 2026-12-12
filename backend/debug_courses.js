import mongoose from 'mongoose';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';
import User from './models/userModel.js';
import Course from './models/courseModel.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: path.join(__dirname, '.env') });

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

const debugCourseOwnership = async () => {
    await connectDB();

    try {
        console.log('\n--- Users ---');
        const users = await User.find({});
        users.forEach(u => console.log(`${u.name} (${u.email}) ID: ${u._id} Role: ${u.role}`));

        console.log('\n--- Courses ---');
        const courses = await Course.find({}).populate('creator');
        courses.forEach(c => {
            console.log(`Course: ${c.title} (${c._id})`);
            console.log(`  Creator: ${c.creator ? c.creator.name : 'Unknown'} (${c.creator ? c.creator._id : c.creator})`);
            console.log(`  Enrolled Students: ${c.enrolledStudents.length}`);
        });

    } catch (error) {
        console.error('Error:', error);
    } finally {
        mongoose.connection.close();
    }
};

debugCourseOwnership();
